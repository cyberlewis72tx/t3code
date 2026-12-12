import type { ProviderInstanceId } from "@t3tools/contracts";
import { msg, useGT, useMessages, type Msg } from "gt-react";
import { RouteIcon } from "lucide-react";
import { createContext, use, useState, type CSSProperties, type ReactNode } from "react";

import { modelPickerModelKey } from "~/components/chat/modelPickerKeys";
import { Badge } from "~/components/ui/badge";
import { SharedTooltipTrigger } from "~/components/ui/shared-tooltip";
import {
  classifyAsk,
  describeRoute,
  rankModels,
  type AskRoute,
  type AutoRoutingMode,
  type ModelRankings,
  type RouteTone,
  type RouteWhy,
} from "./autoRouting";
import { useAutoRoutingMode } from "./autoRoutingMode";

/** Reads the prompt in the composer that owns the model picker. */
type ReadComposerPrompt = () => { readonly value: string };

const AutoRoutingPromptContext = createContext<ReadComposerPrompt | null>(null);

/** Lets a model picker inside these controls rank models for the composer's prompt. */
export function withAutoRoutingPrompt(readPrompt: ReadComposerPrompt, controls: ReactNode) {
  return <AutoRoutingPromptContext value={readPrompt}>{controls}</AutoRoutingPromptContext>;
}

export type AutoRouteWhy = RouteWhy | "auto-top";

export interface AutoRouteHints {
  readonly mode: Exclude<AutoRoutingMode, "off">;
  /** Null until the composer holds an ask. */
  readonly route: AskRoute | null;
  readonly rankings: ModelRankings;
}

const NO_RANKINGS: ModelRankings = { best: null, byKey: new Map() };

/** Null when routing is off or the picker belongs to no composer, such as in Settings. */
export function useAutoRouteHints(
  models: ReadonlyArray<{
    readonly slug: string;
    readonly name: string;
    readonly instanceId: ProviderInstanceId;
    readonly driverKind: string;
    readonly isUnavailable?: boolean | undefined;
  }>,
  getDisabledReason?: (instanceId: ProviderInstanceId, model: string) => string | null,
): AutoRouteHints | null {
  const readPrompt = use(AutoRoutingPromptContext);
  const [mode] = useAutoRoutingMode();
  // The picker mounts when it opens, so it ranks the ask as it stood then.
  const [prompt] = useState(() => readPrompt?.().value ?? "");
  if (readPrompt === null || mode === "off") return null;
  const route = classifyAsk(prompt);
  if (route === null) return { mode, route, rankings: NO_RANKINGS };
  const rankings = rankModels(
    route.row,
    models.map((model) => ({
      key: modelPickerModelKey(model.instanceId, model.slug),
      slug: model.slug,
      name: model.name,
      driverKind: model.driverKind,
      blocked:
        model.isUnavailable === true || Boolean(getDisabledReason?.(model.instanceId, model.slug)),
    })),
  );
  return { mode, route, rankings };
}

/** The badge props for one picker row, or none when the row has no colour. */
export function autoRouteRowProps(
  hints: AutoRouteHints | null,
  modelKey: string,
): { autoRouteTone?: RouteTone; autoRouteWhy?: AutoRouteWhy } {
  const ranking = hints?.rankings.byKey.get(modelKey);
  if (!hints || !ranking) return {};
  return {
    autoRouteTone: ranking.tone,
    autoRouteWhy: ranking.why === "top" && hints.mode === "auto" ? "auto-top" : ranking.why,
  };
}

const TONE_LABELS: Readonly<Record<RouteTone, string | Msg>> = {
  best: msg({ context: "model routing badge: the top pick for this prompt" })`Best`,
  good: msg({ context: "model routing badge: a good fit for this prompt" })`Good`,
  ok: msg({ context: "model routing badge: usable with a trade-off" })`OK`,
  poor: msg({ context: "model routing badge" })`Poor fit`,
  avoid: msg({ context: "model routing badge" })`Don't run here`,
};

const WHY_TEXT: Readonly<Record<AutoRouteWhy, string>> = {
  top: msg("First available choice in your routing table for this ask"),
  "auto-top": msg(
    "Auto starts a new thread on this model, the first available choice in your routing table",
  ),
  listed: msg("Also listed in your routing table for this ask"),
  match: msg("The right strength for this ask"),
  lighter: msg("Lighter than this ask needs, so it may need a retry"),
  heavier: msg("Stronger than this ask needs, so it uses more of your plan"),
  wasteful: msg("Far stronger than this ask needs, so it wastes tokens"),
  reserved: msg("Keeps your Claude and ChatGPT plans for heavy lifting"),
  "too-light": msg("Too light for this ask, so it is likely to need redoing"),
};

const TONE_VARIANTS = {
  best: "info",
  good: "success",
  ok: "warning",
  poor: "warning",
  avoid: "error",
} as const satisfies Record<RouteTone, string>;

// The theme's only warning colour is amber, which sits between yellow and orange, so OK and
// Poor fit tint the warning badge to keep the blue, green, yellow, orange, red order readable.
const TONE_STYLES: Partial<Record<RouteTone, CSSProperties>> = {
  ok: {
    "--warning": "var(--color-yellow-500)",
    "--warning-foreground": "light-dark(var(--color-yellow-700), var(--color-yellow-400))",
  } as CSSProperties,
  poor: {
    "--warning": "var(--color-orange-500)",
    "--warning-foreground": "light-dark(var(--color-orange-700), var(--color-orange-400))",
  } as CSSProperties,
};

export function AutoRouteBadge({ tone, why }: { tone: RouteTone; why: AutoRouteWhy }) {
  const m = useMessages();
  const reason = m(WHY_TEXT[why]);
  const style = TONE_STYLES[tone];
  const badge = (
    <Badge size="sm" variant={TONE_VARIANTS[tone]} className="shrink-0" {...(style && { style })}>
      {m(TONE_LABELS[tone])}
      <span className="sr-only">: {reason}</span>
    </Badge>
  );
  return <SharedTooltipTrigger render={badge} label={reason} align="center" />;
}

/** One line above the model list: what kind of ask this is and why. */
export function AutoRouteSummary({ hints }: { hints: AutoRouteHints | null }) {
  const gt = useGT();
  const m = useMessages();
  if (hints === null) return null;
  const { route, rankings } = hints;
  return (
    <div className="flex items-start gap-1.5 border-b border-border/70 px-3 py-1.5 text-xs leading-snug text-muted-foreground">
      <RouteIcon className="mt-px size-3.5 shrink-0" aria-hidden="true" />
      <p className="min-w-0 text-pretty">
        <span className="font-medium text-foreground">
          {hints.mode === "auto"
            ? gt({ context: "model routing mode name" })`Auto`
            : gt({ context: "model routing mode name" })`Suggest`}
        </span>{" "}
        {route === null
          ? gt`Type your ask first to see suggested models.`
          : rankings.best === null
            ? gt`${{ route: describeRoute(route, m) }}. None of the models listed for it are available.`
            : gt`${{ route: describeRoute(route, m) }}.`}
      </p>
    </div>
  );
}
