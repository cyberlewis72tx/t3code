import { describe, expect, it } from "vite-plus/test";

import { classifyAsk, rankModels, type RoutableModel } from "./autoRouting";

const model = (driverKind: string, slug: string, name: string, blocked = false): RoutableModel => ({
  key: `${driverKind}/${slug}`,
  slug,
  name,
  driverKind,
  blocked,
});

const ACCOUNTS: ReadonlyArray<RoutableModel> = [
  model("antigravity", "gemini-4-hydrogen-orchestrator", "Orchestrator (Hydrogen)"),
  model("antigravity", "gemini-4-hydrogen", "Gemini 4 Hydrogen"),
  model("antigravity", "gemini-pro-orchestrator", "Orchestrator"),
  model("antigravity", "gemini-4-neon", "Gemini 4 Neon"),
  model("antigravity", "claude-opus-5-5", "Claude Opus 5.5"),
  model("grok", "grok-4.7-fast", "Grok 4.7 Fast"),
  model("grok", "grok-4.7", "Grok 4.7"),
  model("acpRegistry", "swe-2.1", "SWE-2.1"),
  model("acpRegistry", "claude-fable-5-2", "Claude Fable 5.2"),
  model("claudeAgent", "claude-fable-5-2", "Claude Fable 5.2"),
  model("claudeAgent", "claude-haiku-5-5", "Claude Haiku 5.5"),
  model("codex", "gpt-6-astra", "GPT-6 Astra"),
];

describe("classifyAsk", () => {
  it.each([
    ["Fix the Blueprint compile error in the UE 5.8 build", 6, "blueprint"],
    ["Find the race condition in the peer link reconnect", 5, "race condition"],
    ["Write the GDD section on combat", 11, "gdd"],
    ["Plan the architecture for the storyboard view", 3, "architecture"],
    ["What does useComposerSend do?", 1, "what does"],
  ] as const)("sorts %j by its cue", (prompt, row, phrase) => {
    expect(classifyAsk(prompt)).toEqual({ row, cue: { kind: "phrase", phrase } });
  });

  it("treats a question that asks for a change as feature work", () => {
    expect(classifyAsk("How do I add a settings row?")).toEqual({
      row: 4,
      cue: { kind: "default" },
    });
  });
});

describe("rankModels", () => {
  it("keeps Claude and ChatGPT plans off feature work", () => {
    const { best, byKey } = rankModels(4, ACCOUNTS);
    expect(best?.key).toBe("grok/grok-4.7");
    expect(byKey.get("antigravity/gemini-pro-orchestrator")).toEqual({
      tone: "good",
      why: "listed",
    });
    expect(byKey.get("grok/grok-4.7-fast")).toEqual({ tone: "ok", why: "lighter" });
    expect(byKey.get("claudeAgent/claude-fable-5-2")).toEqual({ tone: "poor", why: "reserved" });
    expect(byKey.get("codex/gpt-6-astra")).toEqual({ tone: "poor", why: "reserved" });
  });

  it("picks Hydrogen itself for a quick question, not its orchestrator", () => {
    const { best, byKey } = rankModels(1, ACCOUNTS);
    expect(best?.key).toBe("antigravity/gemini-4-hydrogen");
    expect(byKey.get("antigravity/gemini-4-hydrogen-orchestrator")).toEqual({
      tone: "ok",
      why: "heavier",
    });
    expect(byKey.get("antigravity/gemini-4-neon")).toEqual({ tone: "poor", why: "wasteful" });
  });

  it("climbs past a signed-out first choice and flags light models on heavy work", () => {
    const accounts = ACCOUNTS.map((entry) =>
      entry.driverKind === "claudeAgent" ? { ...entry, blocked: true } : entry,
    );
    const { best, byKey } = rankModels(5, accounts);
    expect(best?.key).toBe("antigravity/gemini-4-neon");
    expect(byKey.has("claudeAgent/claude-fable-5-2")).toBe(false);
    expect(byKey.get("antigravity/gemini-4-hydrogen")).toEqual({ tone: "avoid", why: "too-light" });
  });
});
