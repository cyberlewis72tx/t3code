import { msg } from "gt-react";

import { m, type MessageResolver } from "~/i18n/messages";

export type AutoRoutingMode = "off" | "suggest" | "auto";

/** Spec colours: best blue, good green, ok yellow, poor orange, avoid red ("Don't run here"). */
export type RouteTone = "best" | "good" | "ok" | "poor" | "avoid";

export type RouteWhy =
  | "top"
  | "listed"
  | "match"
  | "lighter"
  | "heavier"
  | "wasteful"
  | "reserved"
  | "too-light";

export type RouteRowId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export type RouteCue =
  | { readonly kind: "phrase"; readonly phrase: string }
  | { readonly kind: "question" }
  | { readonly kind: "default" };

export interface AskRoute {
  readonly row: RouteRowId;
  readonly cue: RouteCue;
}

export interface RoutableModel {
  readonly key: string;
  readonly slug: string;
  readonly name: string;
  readonly driverKind: string;
  /** Unavailable or disabled: never the pick, and the picker already marks it. */
  readonly blocked?: boolean;
}

export interface ModelRanking {
  readonly tone: RouteTone;
  readonly why: RouteWhy;
}

export interface ModelRankings<Model extends RoutableModel = RoutableModel> {
  readonly best: Model | null;
  readonly byKey: ReadonlyMap<string, ModelRanking>;
}

const LIGHT = 0;
const STRONG = 1;
const FRONTIER = 2;
type Tier = typeof LIGHT | typeof STRONG | typeof FRONTIER;

interface ModelMatcher {
  readonly phrase: string;
  readonly not?: ReadonlyArray<string>;
  readonly driver?: string;
}

const HYDROGEN: ModelMatcher = { phrase: "hydrogen", not: ["orchestrator"], driver: "antigravity" };
const ORCHESTRATOR: ModelMatcher = { phrase: "orchestrator", driver: "antigravity" };
const CARBON: ModelMatcher = { phrase: "carbon", not: ["orchestrator"], driver: "antigravity" };
const NEON: ModelMatcher = { phrase: "neon", not: ["orchestrator"], driver: "antigravity" };
const OPUS_VIA_ANTIGRAVITY: ModelMatcher = { phrase: "opus", driver: "antigravity" };
const GROK: ModelMatcher = { phrase: "grok 4 7", not: ["fast"], driver: "grok" };
const GROK_FAST: ModelMatcher = { phrase: "grok 4 7 fast", driver: "grok" };
const SWE_2_1: ModelMatcher = { phrase: "swe 2 1" };
const SWE_2_FLASH: ModelMatcher = { phrase: "swe 2 flash" };
const FABLE_VIA_CLAUDE: ModelMatcher = { phrase: "fable", driver: "claudeAgent" };
// Devin bills Fable per token, so it comes after every plan pool.
const FABLE_VIA_DEVIN: ModelMatcher = { phrase: "fable", driver: "acpRegistry" };
const GPT_6_ASTRA: ModelMatcher = { phrase: "gpt 6 astra", driver: "codex" };

interface RouteRow {
  readonly id: RouteRowId;
  readonly tier: Tier;
  readonly candidates: ReadonlyArray<ModelMatcher>;
}

// The spec's routing table, rows 1 to 12, in first choice, then, climb to order. Row 13
// (housekeeping) is the text generation model setting and never routes a prompt.
const ROUTE_ROWS: ReadonlyArray<RouteRow> = [
  { id: 1, tier: LIGHT, candidates: [HYDROGEN, GROK_FAST, GROK] },
  { id: 2, tier: LIGHT, candidates: [HYDROGEN, SWE_2_FLASH, GROK] },
  { id: 3, tier: FRONTIER, candidates: [ORCHESTRATOR, CARBON, FABLE_VIA_CLAUDE, FABLE_VIA_DEVIN] },
  { id: 4, tier: STRONG, candidates: [GROK, ORCHESTRATOR, OPUS_VIA_ANTIGRAVITY] },
  { id: 5, tier: FRONTIER, candidates: [FABLE_VIA_CLAUDE, NEON, GPT_6_ASTRA, FABLE_VIA_DEVIN] },
  {
    id: 6,
    tier: STRONG,
    candidates: [GROK, NEON, OPUS_VIA_ANTIGRAVITY, FABLE_VIA_CLAUDE, FABLE_VIA_DEVIN],
  },
  { id: 7, tier: STRONG, candidates: [GROK, ORCHESTRATOR, OPUS_VIA_ANTIGRAVITY] },
  { id: 8, tier: STRONG, candidates: [GROK, NEON, SWE_2_1, FABLE_VIA_CLAUDE, FABLE_VIA_DEVIN] },
  { id: 9, tier: LIGHT, candidates: [HYDROGEN, SWE_2_1, GROK] },
  { id: 10, tier: STRONG, candidates: [GROK, NEON, OPUS_VIA_ANTIGRAVITY] },
  {
    id: 11,
    tier: STRONG,
    candidates: [OPUS_VIA_ANTIGRAVITY, NEON, FABLE_VIA_CLAUDE, FABLE_VIA_DEVIN],
  },
  { id: 12, tier: LIGHT, candidates: [HYDROGEN, GROK_FAST, SWE_2_1] },
];

const ROUTE_ROW_BY_ID = new Map(ROUTE_ROWS.map((row) => [row.id, row]));

const ROUTE_ROW_LABELS: Readonly<Record<RouteRowId, string>> = {
  1: msg("Quick question"),
  2: msg("Mechanical edit"),
  3: msg("Plan, spec or architecture"),
  4: msg("Normal feature work"),
  5: msg("Hard bug or performance"),
  6: msg("Unreal work"),
  7: msg("Apple or Mac build"),
  8: msg("Code review"),
  9: msg("Failing tests or lint"),
  10: msg("Research"),
  11: msg("Game design writing"),
  12: msg("Many small subtasks"),
};

// First match wins, so specific phrases come before the generic family names.
const TIER_PATTERNS: ReadonlyArray<readonly [string, Tier]> = [
  ["fable", FRONTIER],
  ["gpt 6 astra", FRONTIER],
  ["opus", FRONTIER],
  ["neon", FRONTIER],
  ["carbon", FRONTIER],
  ["argon", FRONTIER],
  ["orchestrator", STRONG],
  ["hydrogen", LIGHT],
  ["flash", LIGHT],
  ["fast", LIGHT],
  ["haiku", LIGHT],
  ["luna", LIGHT],
  ["mini", LIGHT],
  ["nano", LIGHT],
  ["lite", LIGHT],
  ["kimi", LIGHT],
  ["llama", LIGHT],
  ["qwen", LIGHT],
  ["gemma", LIGHT],
  ["ollama", LIGHT],
  ["grok", STRONG],
  ["swe", STRONG],
  ["sonnet", STRONG],
  ["gpt", STRONG],
  ["gemini", STRONG],
  ["composer", STRONG],
  ["claude", STRONG],
];

// Claude and ChatGPT plans are kept for frontier heavy lifting.
const RESERVED_DRIVERS: ReadonlySet<string> = new Set(["claudeAgent", "codex"]);

// Checked in order; the first rule with a phrase in the ask decides its row.
const ASK_RULES: ReadonlyArray<{
  readonly row: RouteRowId;
  readonly phrases: ReadonlyArray<string>;
}> = [
  {
    row: 6,
    phrases: [
      "unreal",
      "ue4",
      "ue5",
      "ue 5",
      "blueprint",
      "blueprints",
      "uasset",
      "uproject",
      "uplugin",
      "niagara",
      "nanite",
      "lumen",
      "metahuman",
      "uclass",
      "uproperty",
      "ufunction",
      "ustruct",
      "unrealbuildtool",
      "gameplay ability",
    ],
  },
  {
    row: 7,
    phrases: [
      "xcode",
      "ios",
      "ipados",
      "macos",
      "watchos",
      "visionos",
      "swift",
      "swiftui",
      "testflight",
      "app store",
      "codesign",
      "code signing",
      "notarize",
      "notarization",
      "provisioning profile",
      "cocoapods",
      "pod install",
      "mac app",
      "dmg",
    ],
  },
  {
    row: 5,
    phrases: [
      "race condition",
      "deadlock",
      "memory leak",
      "leaks memory",
      "segfault",
      "segmentation fault",
      "crash",
      "crashes",
      "crashing",
      "performance",
      "perf",
      "slow",
      "slower",
      "latency",
      "profiling",
      "profiler",
      "concurrency",
      "concurrent",
      "thread safety",
      "intermittent",
      "hangs",
      "freezes",
      "stack overflow",
      "corruption",
      "regression",
      "bottleneck",
      "fps",
      "frame rate",
      "stutter",
      "jank",
      "out of memory",
      "root cause",
    ],
  },
  {
    row: 8,
    phrases: ["review", "code review", "audit", "look over", "sanity check", "second opinion"],
  },
  {
    row: 9,
    phrases: [
      "failing test",
      "failing tests",
      "tests fail",
      "tests failing",
      "test fails",
      "test failing",
      "test failure",
      "test failures",
      "flaky test",
      "flaky tests",
      "broken tests",
      "fix the tests",
      "lint",
      "linter",
      "linting",
      "eslint",
      "oxlint",
      "typecheck",
      "type check",
      "type error",
      "type errors",
      "tsc",
      "ci is red",
      "ci failing",
      "ci fails",
      "ci failure",
    ],
  },
  {
    row: 11,
    phrases: [
      "game design",
      "gdd",
      "lore",
      "worldbuilding",
      "world building",
      "narrative",
      "storyline",
      "backstory",
      "quest",
      "quests",
      "level design",
      "game balance",
      "balance pass",
      "difficulty curve",
      "game economy",
      "progression",
      "pillars",
      "core loop",
      "gameplay loop",
      "game mechanic",
      "game mechanics",
      "dialogue",
      "boss fight",
    ],
  },
  {
    row: 3,
    phrases: [
      "plan out",
      "plan the",
      "plan how",
      "make a plan",
      "write a plan",
      "draft a plan",
      "planning",
      "implementation plan",
      "migration plan",
      "spec",
      "specification",
      "architecture",
      "architect",
      "design doc",
      "design document",
      "rfc",
      "roadmap",
      "system design",
      "technical design",
    ],
  },
  {
    row: 2,
    phrases: [
      "rename",
      "renaming",
      "typo",
      "typos",
      "spelling",
      "misspelled",
      "reformat",
      "formatting",
      "prettier",
      "indentation",
      "bump the version",
      "version bump",
      "wording",
      "reword",
      "rephrase",
      "copy edit",
      "config value",
      "change the value",
      "update the value",
      "change the label",
      "change the text",
    ],
  },
  {
    row: 12,
    phrases: [
      "in parallel",
      "parallelize",
      "parallelise",
      "fan out",
      "subtasks",
      "sub tasks",
      "bulk",
      "every file",
      "all files",
      "each file",
      "across all",
    ],
  },
  {
    row: 10,
    phrases: [
      "research",
      "compare",
      "comparison",
      "versus",
      "vs",
      "alternatives",
      "pros and cons",
      "which is better",
      "evaluate",
      "investigate",
      "read the docs",
      "look up",
      "find out",
      "benchmark",
      "best practice",
      "best practices",
      "what are the options",
    ],
  },
  {
    row: 1,
    phrases: [
      "explain",
      "what does",
      "what is",
      "what are",
      "how does",
      "how do",
      "why does",
      "why is",
      "where is",
      "where does",
      "walk me through",
      "tell me about",
      "describe",
      "summarize",
      "summarise",
    ],
  },
];

// A question that also asks for a change ("how do I add…") is feature work, not a quick answer.
const CHANGE_PHRASES: ReadonlyArray<string> = [
  "implement",
  "add",
  "build",
  "create",
  "fix",
  "write",
  "make",
  "change",
  "update",
  "refactor",
  "remove",
  "delete",
  "move",
  "migrate",
  "integrate",
  "set up",
  "install",
  "deploy",
];

const QUESTION_MAX_WORDS = 25;

function normalize(text: string): string {
  return ` ${text
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, " ")
    .trim()} `;
}

const hasPhrase = (normalized: string, phrase: string) => normalized.includes(` ${phrase} `);

/** Sorts an ask into a row of the routing table, with the cue that decided it; null when blank. */
export function classifyAsk(prompt: string): AskRoute | null {
  const normalized = normalize(prompt);
  if (normalized.trim() === "") return null;
  const asksForChange = CHANGE_PHRASES.some((phrase) => hasPhrase(normalized, phrase));
  for (const rule of ASK_RULES) {
    if (rule.row === 1 && asksForChange) break;
    // The longest phrase found ("architecture" over "plan the") reads best as the reason.
    const [cue] = rule.phrases
      .map((phrase) => ({ phrase, at: normalized.indexOf(` ${phrase} `) }))
      .filter(({ at }) => at >= 0)
      .toSorted((left, right) => right.phrase.length - left.phrase.length || left.at - right.at);
    if (cue) return { row: rule.row, cue: { kind: "phrase", phrase: cue.phrase } };
  }
  const isShortQuestion =
    !asksForChange &&
    prompt.trim().endsWith("?") &&
    normalized.trim().split(" ").length <= QUESTION_MAX_WORDS;
  return isShortQuestion
    ? { row: 1, cue: { kind: "question" } }
    : { row: 4, cue: { kind: "default" } };
}

function matches(matcher: ModelMatcher, model: RoutableModel, normalized: string): boolean {
  return (
    (matcher.driver === undefined || matcher.driver === model.driverKind) &&
    hasPhrase(normalized, matcher.phrase) &&
    !(matcher.not ?? []).some((phrase) => hasPhrase(normalized, phrase))
  );
}

function modelTier(normalized: string): Tier | null {
  return TIER_PATTERNS.find(([phrase]) => hasPhrase(normalized, phrase))?.[1] ?? null;
}

const TONE_SEVERITY: Readonly<Record<RouteTone, number>> = {
  best: 0,
  good: 1,
  ok: 2,
  poor: 3,
  avoid: 4,
};

function rankByTier(model: RoutableModel, normalized: string, row: RouteRow): ModelRanking | null {
  const tier = modelTier(normalized);
  if (tier === null) return null;
  const distance = tier - row.tier;
  const ranking: ModelRanking =
    distance <= -2
      ? { tone: "avoid", why: "too-light" }
      : distance === -1
        ? { tone: "ok", why: "lighter" }
        : distance === 0
          ? { tone: "good", why: "match" }
          : distance === 1
            ? { tone: "ok", why: "heavier" }
            : { tone: "poor", why: "wasteful" };
  if (
    RESERVED_DRIVERS.has(model.driverKind) &&
    row.tier !== FRONTIER &&
    TONE_SEVERITY[ranking.tone] < TONE_SEVERITY.poor
  ) {
    return { tone: "poor", why: "reserved" };
  }
  return ranking;
}

/** Colours every model for one row; the best is the first available listed model, in table order. */
export function rankModels<Model extends RoutableModel>(
  rowId: RouteRowId,
  models: ReadonlyArray<Model>,
): ModelRankings<Model> {
  const row = ROUTE_ROW_BY_ID.get(rowId)!;
  const available = models
    .filter((model) => model.blocked !== true)
    .map((model) => ({ model, normalized: normalize(`${model.slug} ${model.name}`) }));
  let best: Model | null = null;
  for (const candidate of row.candidates) {
    const found = available.find(({ model, normalized }) => matches(candidate, model, normalized));
    if (found) {
      best = found.model;
      break;
    }
  }
  const byKey = new Map<string, ModelRanking>();
  for (const { model, normalized } of available) {
    const ranking: ModelRanking | null =
      model === best
        ? { tone: "best", why: "top" }
        : row.candidates.some((candidate) => matches(candidate, model, normalized))
          ? { tone: "good", why: "listed" }
          : rankByTier(model, normalized, row);
    if (ranking) byKey.set(model.key, ranking);
  }
  return { best, byKey };
}

/** The row an ask was sorted into and the cue that decided it, for the picker and the route note. */
export function describeRoute(route: AskRoute, resolve: MessageResolver = m): string {
  const kind = resolve(ROUTE_ROW_LABELS[route.row]);
  switch (route.cue.kind) {
    case "phrase":
      return resolve(msg`${{ kind }}, because your ask mentions “${{ phrase: route.cue.phrase }}”`);
    case "question":
      return resolve(msg`${{ kind }}, because your ask is a short question`);
    case "default":
      return resolve(msg`${{ kind }}, the default when no keywords match`);
  }
}
