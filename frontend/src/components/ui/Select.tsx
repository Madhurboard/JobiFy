import * as RS from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import { uiLayer } from "./layer";

export interface SelectOption { value: string; label: string }

/** A styled dropdown (Radix Select): keyboard and screen-reader complete, in place of the browser's native one. */
export function Select({ value, onValueChange, options, placeholder = "Select", disabled, "aria-label": ariaLabel, className = "" }: {
  value: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  "aria-label"?: string;
  className?: string;
}) {
  return (
    <RS.Root value={value === "" ? undefined : value} onValueChange={onValueChange} disabled={disabled}>
      <RS.Trigger className={`ui-select ${className}`} aria-label={ariaLabel}>
        <span className="ui-select-v"><RS.Value placeholder={placeholder} /></span>
        <RS.Icon asChild><ChevronDown size={14} aria-hidden="true" /></RS.Icon>
      </RS.Trigger>
      <RS.Portal container={uiLayer()}>
        <RS.Content className="ui-menu" position="popper" sideOffset={4} collisionPadding={8}>
          <RS.Viewport className="ui-menu-vp">
            {options.map((o) => (
              <RS.Item key={o.value} value={o.value} className="ui-item">
                <RS.ItemText>{o.label}</RS.ItemText>
                <RS.ItemIndicator className="ui-item-ind"><Check size={14} aria-hidden="true" /></RS.ItemIndicator>
              </RS.Item>
            ))}
          </RS.Viewport>
        </RS.Content>
      </RS.Portal>
    </RS.Root>
  );
}
