import bubPortrait from "@bubbots/ui-tokens/bub-portrait.webp";
import { Image } from "react-native";

export function BubPortrait({ size }: { size: number }) {
  return (
    <Image
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      source={bubPortrait}
      style={{ alignSelf: "center", width: size, height: size }}
    />
  );
}
