# FnOS Packaging Notes

This repository now includes an FnOS application package for the Snake game.

## Package layout

- `manifest` defines the FnOS app metadata and desktop launch entry.
- `cmd/main` starts and stops the packaged Docker service with Docker Compose.
- `config/privilege` and `config/resource` provide the app runtime configuration.
- `app/docker/docker-compose.yaml` serves the game with `nginx`.
- `app/ui/config` defines the FnOS desktop icon launch behavior.
- `app/site/` contains the static files that ship inside the FnOS app package.

## Build flow

1. Keep editing the root game files: `index.html`, `script.js`, and `styles.css`.
2. Run `powershell -ExecutionPolicy Bypass -File .\tools\sync-fnos-assets.ps1` to copy the latest game files into `app/site`.
3. Run `fnpack build` from the repository root on a machine with the official FnOS `fnpack` tool installed.
4. Install the generated `.fpk` file in FnOS.

## Install behavior

After installation, FnOS should show a `Neon Snake` desktop icon.
Clicking the icon opens the packaged web app in an iframe window backed by the app's internal `nginx` container on port `8080`.

## Assumptions

- The package targets `x86_64` FnOS.
- FnOS provides `docker compose` or `docker-compose` for packaged apps.
- The current package uses a fixed container name, `neon-snake-web`, because the lifecycle status check needs a stable target.

## Sources used

- Official FnOS developer docs: `fnpack`, environment variables, and icon requirements on `developer.fnnas.com`.
- Supplemental community packaging examples for `manifest`, `app/ui/config`, and desktop launch behavior from the FnOS forum and mirrored writeups.
