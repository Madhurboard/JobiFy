import * as RS from "@radix-ui/react-switch";

/** An on/off switch (Radix Switch) in place of the native checkbox. */
export function Switch({ checked, onCheckedChange, disabled, "aria-label": ariaLabel }: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  "aria-label": string;
}) {
  return (
    <RS.Root className="ui-switch" checked={checked} onCheckedChange={onCheckedChange} disabled={disabled} aria-label={ariaLabel}>
      <RS.Thumb className="ui-switch-thumb" />
    </RS.Root>
  );
}
