import { msg, useGT, useMessages } from "gt-react";
import { CheckIcon } from "lucide-react";

import { SettingResetButton, SettingsRow } from "~/components/settings/settingsLayout";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { useAutoRoutingMode } from "./autoRoutingMode";

const MODE_OPTIONS = [
  { value: "off", label: msg({ context: "model routing mode" })`Off` },
  { value: "suggest", label: msg({ context: "model routing mode" })`Suggest` },
  { value: "auto", label: msg({ context: "model routing mode" })`Auto` },
] as const;

export function AutoRoutingSettingsRow() {
  const gt = useGT();
  const m = useMessages();
  const [mode, setMode] = useAutoRoutingMode();
  const options = MODE_OPTIONS.map((option) => ({ ...option, label: m(option.label) }));
  return (
    <SettingsRow
      id="iacovetti-auto-routing"
      title={gt`Auto routing`}
      description={gt`Ranks your models for each ask with your routing table. Suggest colors the model list; Auto also starts each new thread on the best one.`}
      devicePreference
      resetAction={
        mode !== "off" ? (
          <SettingResetButton
            ariaLabel={gt`Turn off auto routing`}
            onClick={() => setMode("off")}
          />
        ) : null
      }
      control={
        <Select
          value={mode}
          onValueChange={(value) => {
            const option = options.find((candidate) => candidate.value === value);
            if (option) setMode(option.value);
          }}
        >
          <SelectTrigger
            size="sm"
            className="w-auto min-w-0 max-w-full"
            aria-label={gt`Auto routing`}
          >
            <SelectValue>{options.find((option) => option.value === mode)?.label}</SelectValue>
          </SelectTrigger>
          <SelectPopup align="end" alignItemWithTrigger={false}>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                <span className="flex items-center justify-between gap-4">
                  {option.label}
                  {mode === option.value && <CheckIcon aria-hidden="true" />}
                </span>
              </SelectItem>
            ))}
          </SelectPopup>
        </Select>
      }
    />
  );
}
