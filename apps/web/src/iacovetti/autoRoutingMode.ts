import * as Schema from "effect/Schema";

import { readLocalStorageValue, useLocalStorage } from "~/hooks/useLocalStorage";
import type { AutoRoutingMode } from "./autoRouting";

// Saved per device, like the send shortcut: each machine decides whether it routes.
const AUTO_ROUTING_MODE_KEY = "iacovetti:auto-routing-mode:v1";
const AutoRoutingModeSchema = Schema.Literals(["off", "suggest", "auto"]);
const DEFAULT_AUTO_ROUTING_MODE: AutoRoutingMode = "off";

export function useAutoRoutingMode() {
  return useLocalStorage(AUTO_ROUTING_MODE_KEY, DEFAULT_AUTO_ROUTING_MODE, AutoRoutingModeSchema);
}

export function readAutoRoutingMode(): AutoRoutingMode {
  return readLocalStorageValue(
    AUTO_ROUTING_MODE_KEY,
    DEFAULT_AUTO_ROUTING_MODE,
    AutoRoutingModeSchema,
  );
}
