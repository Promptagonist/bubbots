import { Field, FieldLabel, InputGroup, InputGroupAddon, InputGroupInput } from "@bubbots/ui-web";
import type { ComponentProps, ReactNode } from "react";

export function AuthCredentialField({
  id,
  label,
  icon,
  children,
  ...input
}: ComponentProps<typeof InputGroupInput> & {
  id: string;
  label: string;
  icon: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id} className="sr-only">
        {label}
      </FieldLabel>
      <InputGroup size="xl">
        <InputGroupAddon className="ps-4" aria-hidden="true">
          {icon}
        </InputGroupAddon>
        <InputGroupInput {...input} id={id} className="ps-1.5" />
      </InputGroup>
      {children}
    </Field>
  );
}
