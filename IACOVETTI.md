# Iacovetti Workspace fork

This repository is Scott Iacovetti's fork of [T3 Code](https://github.com/pingdotgg/t3code). It is unofficial and not affiliated with T3 Tools, Inc. (see [TRADEMARK.md](TRADEMARK.md)).

The fork exists to add screens to T3 Code for game-design work. Everything else lives in the workspace repo, [cyberlewis72tx/mak-router](https://github.com/cyberlewis72tx/mak-router), and reaches T3 through files T3 already reads.

## What goes where

| In this fork                                                                                                                                    | In the workspace repo                                                                                          |
| ----------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| UI that T3 has no extension point for: Chat/CLI view switch, Guide rail, storyboard (board) view, Cleanup panel, trail and art panels, branding | Rules (AGENTS.md), `lanes.json`, skills, knowledge packs, MCP servers, workflows, preflight, guardrails, evals |

Before adding code here, check whether it can be an MCP server (`mcpServers` in settings), a workflow (`~/.t3/workflows`), a skill, a project script in `t3.json`, or a local ACP provider. If it can, it belongs in the workspace repo.

## Rules for fork code

- **Own folder.** Fork code lives in `iacovetti/` folders (for example `apps/web/src/iacovetti/`, `apps/server/src/iacovetti/`) and sits behind a setting that is off by default.
- **Small hooks.** An upstream file may only gain a short call into an `iacovetti/` folder. Mark each with `// iacovetti:` so a sync conflict is easy to spot. Never reformat or restructure upstream code.
- **Same bar as upstream.** AGENTS.md applies in full: performance budgets, every surface, i18n, tests.
- **Orca code.** Anything copied from stablyai/orca (MIT) keeps the Lovecast Inc. notice in `THIRD_PARTY_NOTICES`. Origami is closed source: use its ideas only.

## Staying in sync

`.github/workflows/iacovetti-upstream-sync.yml` merges upstream `main` into the `upstream-sync` branch every Monday and opens a pull request. Merge it with a merge commit, never a squash or rebase, so the next sync finds the shared history. It needs the `UPSTREAM_SYNC_TOKEN` secret.

Upstream's own CI runs on Blacksmith runners that this fork cannot use, so `.github/workflows/iacovetti-ci.yml` runs the core typechecks, tests and build on GitHub-hosted runners.
