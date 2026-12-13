# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

A personal, single-account Bluesky/atproto setup built from two upstream forks:

| Directory     | Upstream                    | Target deployment                                    |
| ------------- | --------------------------- | ---------------------------------------------------- |
| `Networkapp/` | `bluesky-social/social-app` | `rana.blue` – custom client replacing `bsky.app`     |
| `Dataserver/` | `bluesky-social/pds`        | `data.rana.blue` – self-hosted Personal Data Server  |

The account's identity is a `did:plc` registered with `plc.directory` (the PDS default, `PDS_DID_PLC_URL`). Everything else in the network (AppView `api.bsky.app`, relay `bsky.network`, moderation `mod.bsky.app`) is still Bluesky's; only the client and the PDS are self-run.

Both directories are currently unmodified upstream snapshots: branding, bundle IDs, hostnames and service URLs still say Bluesky. The two projects are independent (separate lockfiles, toolchains and deploy paths); there is no root-level package manager or build. Run commands from inside the relevant directory.

Each directory has its own `AGENTS.md` (imported by a one-line `CLAUDE.md`). Read it before working there; this file only covers what spans both.

## Repository state to be aware of

- Git layout is a bare repo (`../.git.d`) with worktrees; `main/` is the `main` worktree.
- History is upstream social-app history plus one commit (`chore: initial commit`) that moved the app out of the repo root and added `Dataserver/`.
- **`Networkapp/` is recorded in the index as a gitlink (mode 160000 → `fa6679270`) with no `.gitmodules` and no nested `.git`.** Files under `Networkapp/` are therefore invisible to git: edits there do not show in `git status`, cannot be committed, and a fresh clone gets an empty directory. Until this is converted to regular tracked files (or a real submodule), do not assume changes in `Networkapp/` are being versioned, and point this out when asked to commit work there.
- The root `.gitignore` is a copy of social-app's; its root-anchored patterns (`/ios/`, `/android/`, `/dist/`) do not apply under `Networkapp/`, which has its own copy.

## Networkapp (client)

React Native + Expo app for iOS, Android and web, using pnpm (version pinned in `package.json` `devEngines`) and Node from `.nvmrc`. `Networkapp/AGENTS.md` is the authoritative guide for conventions (ALF styling, Lingui i18n, TanStack Query patterns, platform file extensions, the dialog-close footgun, React Compiler). `docs/build.md` covers native setup.

```bash
cd Networkapp
pnpm install --frozen-lockfile   # postinstall generates src/lexicons and compiles locales
pnpm web                         # web dev server
pnpm start                       # Expo dev client (native), after pnpm prebuild / pnpm ios / pnpm android
pnpm test                        # Jest
pnpm test path/to/file.test.ts   # single file; add -t "name" for one test
pnpm lint                        # Oxlint
pnpm typecheck                   # tsc for ios, android and web configs
pnpm prettier                    # format check
pnpm build-web                   # production web export into the bskyweb static dir
```

Always go through the pnpm scripts, not the underlying tools. Do not run `pnpm intl:extract` / `intl:compile` by hand.

Pieces beyond `src/`:

- `bskyweb/` – Go server that serves the built web bundle and server-rendered meta/embeds (`make build|test|lint|run-dev-bskyweb`). This plus `pnpm build-web` (root `Dockerfile`) is what a `rana.blue` web deployment consists of.
- `bskyembed/`, `bskylink/`, `bskyogcard/` – separate pnpm projects for post embeds, the link shortener/redirector and OG card images, each with its own Dockerfile at `Networkapp/` root.
- `modules/` – local native Expo modules and iOS extensions (share extension, notification service, app clip, widgets).
- `dev-env/` – mock atproto backend for Maestro E2E flows in `__e2e__/` (`pnpm e2e:mock-server`, `pnpm e2e:build`, `pnpm e2e:run __e2e__`).

Where the fork diverges from upstream (the work of turning this into `rana.blue`):

- `src/lib/constants.ts` – default service (`BSKY_SERVICE = https://bsky.social`), public AppView, embed/video/GIF/link-card hosts, help/ToS links. Pointing the default PDS at `data.rana.blue` starts here.
- `src/env/common.ts` and `.env.example` – proxy DIDs and Bluesky-operated endpoints (metrics, Growthbook, Sentry, bitdrift, geolocation, app-config workers). These are Bluesky's telemetry and config services and should be replaced or disabled, not left pointing upstream.
- `app.config.js` – app name, slug, URL scheme, bundle/package IDs (`xyz.blueskyweb.app`), app groups, associated domains (`applinks:bsky.app`), OTA update URL.
- `README.md` "Forking guidelines" and `ASSETS.md` – upstream requires forks to change branding, support links and analytics, and some assets (`assets/illustrations/`, `assets/icons/`, logos, some fonts) are **not** MIT-licensed and must be replaced before shipping.

## Dataserver (PDS)

A thin distribution wrapper, not the PDS implementation: `service/index.ts` boots `@atproto/pds` (pinned in `service/package.json`) with env-derived config, adds a `/tls-check` route for Caddy on-demand TLS, and enforces the invite-code policy. Real PDS behaviour lives in the upstream `@atproto/pds` npm package. There is no test suite or lint setup here.

- `Dockerfile` – builds the image (Node + `goat` CLI); `compose.yaml` runs `pds` + `caddy` + `watchtower`, all on host networking with data under `/pds` and config in `/pds/pds.env` (template: `sample.env`).
- `installer.sh` – one-shot VPS installer that writes `/pds/pds.env`, the Caddyfile and a systemd unit; `pdsadmin.sh` + `pdsadmin/*.sh` are the on-server admin commands (`account`, `create-invite-code`, `request-crawl`, `update`).
- `monitoring/` – optional Prometheus/Grafana stack; `ACCOUNT_MIGRATION.md` – moving an existing account onto this PDS.
- `compose.yaml` and the `Dockerfile` labels still reference `ghcr.io/bluesky-social/pds:0.4`; the CI workflow publishes to `ghcr.io/<this repo>` instead.

```bash
cd Dataserver
docker build -t pds .                             # build the image locally
cd service && pnpm update @atproto/pds@<version>  # bump the PDS (see PUBLISH.md for version/tag scheme)
```

Version scheme (`PUBLISH.md`, `ver()` in `service/index.ts`): the distro stays on `0.4.x`; `@atproto/pds` `0.M.P` becomes `0.4.M` + zero-padded `PPP` (e.g. `0.8.9` → `0.4.8009`). Git tag `v0.4.x` drives the Docker tags.

Hard rule from `Dataserver/AGENTS.md`: never set `PDS_UNSAFE_DISABLE_INVITE_CODES=true` or `PDS_INVITE_REQUIRED=false` for an internet-reachable PDS, never add an option that does, and do not remove the startup warning in `service/index.ts`, the invite warning in `pdsadmin/update.sh`, or `PDS_INVITE_REQUIRED=true` in `sample.env` / `installer.sh`. This is a single-account server; create the account with `pdsadmin account create` or an invite code.

## How the two halves connect

The client talks XRPC to whatever PDS the user signs in to; the PDS proxies `app.bsky.*` reads to the AppView named in `PDS_BSKY_APP_VIEW_URL`/`_DID` and announces itself to the relay in `PDS_CRAWLERS`. So `rana.blue` → `data.rana.blue` → Bluesky AppView/relay. `PDS_HOSTNAME=data.rana.blue` requires DNS for the host (and a wildcard only if handles are issued under it); a handle on `rana.blue` itself is verified via DNS TXT `_atproto` or `/.well-known/atproto-did` served from that domain.
