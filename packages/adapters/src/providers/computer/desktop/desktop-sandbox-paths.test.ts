import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  isAllowedDesktopPath,
  normalizeDesktopWorkspacePath,
} from "../../../computers/sandbox/desktop-sandbox-paths.js";
import { WorkspacePathError } from "../../../computers/screens/computer-support.js";

describe("desktop sandbox path rules", () => {
  it("compares Windows roots case-insensitively without accepting siblings or other drives", () => {
    const roots = ["C:\\Users\\Owner\\Bub Bots\\bot"];

    expect(
      isAllowedDesktopPath("c:\\users\\owner\\bubbots\\BOT\\notes.txt", roots, path.win32),
    ).toBe(true);
    expect(
      isAllowedDesktopPath("C:\\Users\\Owner\\Bub Bots\\bot-other\\notes.txt", roots, path.win32),
    ).toBe(false);
    expect(isAllowedDesktopPath("D:\\notes.txt", roots, path.win32)).toBe(false);
  });

  it("handles explicitly allowed UNC roots without accepting sibling shares", () => {
    const roots = ["\\\\server\\share\\bubbots\\bot"];

    expect(
      isAllowedDesktopPath("\\\\SERVER\\share\\bubbots\\BOT\\notes.txt", roots, path.win32),
    ).toBe(true);
    expect(
      isAllowedDesktopPath("\\\\server\\share-other\\bubbots\\bot\\notes.txt", roots, path.win32),
    ).toBe(false);
  });

  it.each([
    "C:\\outside.txt",
    "C:outside.txt",
    "\\\\server\\share\\outside.txt",
    "\\\\?\\C:\\outside.txt",
    "notes.txt:secret",
    "NUL.txt",
    "COM1.log",
    "trailing-dot.",
    "trailing-space ",
  ])("rejects ambiguous or special Windows path %s", (requested) => {
    expect(() => normalizeDesktopWorkspacePath(requested, "win32")).toThrow(/escapes/i);
  });

  it("keeps ordinary portable paths and the virtual root syntax", () => {
    expect(normalizeDesktopWorkspacePath("/notes/result.txt", "win32")).toBe("notes/result.txt");
    expect(normalizeDesktopWorkspacePath("notes/result.txt", "linux")).toBe("notes/result.txt");
  });
});

describe("desktop path refusals", () => {
  it.each(["//server/share/file.txt", "notes/CON.txt", "../outside.txt"])(
    "refuses %s as a path leaving the workspace",
    (value) => {
      expect(() => normalizeDesktopWorkspacePath(value, "win32")).toThrow(WorkspacePathError);
    },
  );
});
