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

## Phone app

`.github/workflows/iacovetti-android.yml` builds the Android app from `apps/mobile` as **Iacovetti Workspace** (`com.iacovetti.workspace`) and uploads `iacovetti-workspace.apk` as a workflow artifact. The fork's build has no T3 Connect, no over-the-air updates from T3's Expo project, no crash reporting and no verified links to T3's domains. It reaches hosts directly, for example over Tailscale, after pairing once with a code from the host.

## Desktop apps

`.github/workflows/iacovetti-desktop.yml` builds the Mac (Apple silicon DMG) and Windows (x64 installer) apps, unsigned, as workflow artifacts. Because this fork is public, main publishes the apps to the `desktop-latest` and `android-latest` releases only when the repository variable `IACOVETTI_PUBLISH_RELEASES` is `true`; it is unset until Scott decides to share builds publicly. Never copy `.env.example` into a build: it holds T3 Connect's relay and sign-in settings.

## Device addresses

This repository is public. Keep tailnet names, device addresses and pairing links out of it; each device keeps them in its own settings after pairing.

## Lock each host

T3's managed policy file turns off everything that could reach T3 on a host: update checks (an update would install T3's official runtime from npm), T3 Connect and analytics. Save this as `/Library/Application Support/T3Code/policy.json` on a Mac or `C:\Program Files\T3Code\policy.json` on Windows, with admin rights and no byte-order mark:

```json
{
  "schemaVersion": 1,
  "organization": "Iacovetti",
  "limits": { "connect": false, "telemetry": false, "updates": { "mode": "off" } }
}
```

Check a copy first with `node apps/server/src/bin.ts policy check <file>` (run from `apps/server`): the app refuses to start with a file it cannot read. The app then shows "Managed by Iacovetti" beside the locked controls. Delete the file to undo. Phones and tablets only connect to hosts, so they need no policy.

## Never install T3's own builds

Don't install the `t3` CLI from npm or run `t3 update` / `t3 service install` from it. They download T3's official runtime from `pingdotgg/t3code` releases, which sends usage data to T3. Likewise, use this fork's apps instead of `app.t3.codes` or T3's store apps.
