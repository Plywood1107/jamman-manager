# Changelog

All notable changes to JamMan Manager are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
aims to follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Fixed

- On a JamMan Delay over USB, the pedal dialog no longer offers footswitch button settings, which
  are fixed on that pedal and failed with "The pedal did not take the new button setting". It says
  free space is not reported instead of showing 0 B, and warns that the app can't see which patch
  the pedal has loaded. The Delay reports none of these (#136).

## [0.1.0] - 2026-11-29

First stable release. It includes everything in 0.1.0-rc.1 below, plus the changes in this section.
The macOS and Windows installers are still **not signed**: macOS asks you to allow the app in
System Settings → Privacy & Security the first time, Windows SmartScreen warns before installing,
and auto-update does not work on macOS until the app is signed and notarized.

### Fixed

- Creating or editing a patch no longer marks it as a JamMan Stereo patch on other JamMan models.
  The app keeps the `device` the patch already has; a new patch takes the one its neighbours use,
  or the one its folder implies (`JamManDelay/`), and only falls back to `JamManStereo` (#136).
- Editing a patch keeps its `<Metadata>` (e.g. `<Author>DigiTech</Author>` on factory patches)
  instead of emptying it (#138).
- Over USB, the app finds any DigiTech serial device and lets the pedal's own family check decide,
  so JamMan models whose USB product ID differs from the Stereo's are no longer missed (#138).
- On Linux, when the pedal is found but the user may not open its serial port, the app says so and
  explains how to join the `dialout` group, instead of showing the system's "Permission denied" (#140).
- When another program has the pedal's serial port open (DigiTech's JamManager, a serial terminal),
  the app says so instead of showing "Resource busy" or "Access denied" (#141).

### Added

- The patch form warns when a picked WAV is longer than 10 minutes, the longest loop the JamMan
  Solo XT takes (#138).
- `docs/devices.md`: which JamMan models are confirmed (Stereo, Delay, Solo XT, Solo HD) and on
  what evidence, plus a "Device report" issue form to help support a model without owning one (#139).

### Changed

- Electron 45.2.3 → 45.4.1 and music-metadata 11.16.1 → 12.8.0, plus minor and patch updates of
  the build and test tooling (#129, #130, #146, #147).
- Dependabot proposes updates monthly, a week after each release (#142).
- `lint-staged` is a root devDependency, so the pre-commit hook finds it after `npm ci`.

## [0.1.0-rc.1] - 2026-11-10

First release candidate. The macOS and Windows installers are **not signed** yet: macOS asks you
to allow the app in System Settings → Privacy & Security the first time, and auto-update does not
work on macOS until the app is signed and notarized.

### Added

- Browse and play the patches of a JamMan Stereo connected over USB, without removing the SD card.
  The **Pedal** key connects and lets you open the internal memory or the SD card. Phrase audio
  streams from the pedal and is cached locally once played to the end.
- Over USB, create, edit, delete and sort patches, add phrases and replace their WAV files (with
  upload progress), with undo and redo. Audio an undo may need is parked on the pedal itself, so
  it never crosses the cable twice.
- Over USB, back up a bank to a ZIP file and restore one onto it (merge or replace, with undo), and
  download a bank's audio ahead of time. Downloads and uploads show progress and can be stopped;
  a download resumes where it stopped.
- Over USB, playlists: the same `.jamman-playlists.json` as on a card, in the bank's folder.
- Over USB, the app follows the pedal live (the loaded patch, unsaved state, SD card, free space),
  asks before changing the patch the pedal is using, makes the pedal reload it afterwards, and sets
  the footswitch buttons.
- `docs/usb-protocol.md`: the pedal's USB protocol, and `tools/greenglass.py`, a small client to
  try it from a terminal.
- `npm run verify` (typecheck + lint + unit tests) and a Husky `pre-push` hook that runs it.
- `.nvmrc` pinning Node 24.
- `publish` configuration in `electron-builder.mjs` so tagged releases upload installers and
  auto-update metadata to a draft GitHub release.
- Conditional code signing for releases. macOS: Developer ID signing with the hardened runtime and
  notarization through an App Store Connect API key. Windows: Azure Trusted Signing, or a `.pfx`
  certificate as an alternative. Each is enabled only when its secrets exist in GitHub Actions; without
  them the build is unsigned, succeeds, and warns in the log. A half-configured platform fails the
  release job early. `electron-builder.mjs` logs a `[signing]` line per platform.
- "Code signing and releases" section in `BUILD.md`: exact secret and variable names with how to obtain
  them, how to test a signed build locally, and an end-to-end auto-update checklist.
- This changelog.

### Changed

- A failed update check (offline, rate-limited, or a tag whose release is still a draft) is logged
  and no longer rejects app startup.
- The Windows portable build is named `...-win-x64-portable.exe`, so it no longer overwrites the
  installer in the release.
- `release.yml` creates tags with a prerelease suffix (`v0.1.0-rc.1`) as GitHub pre-releases.
- The E2E job in CI builds with `--publish never`, so pushes to `main` no longer fail trying to
  publish to GitHub without a token.
- `release.yml` builds each platform in its own step so signing secrets are only passed to the platform
  that uses them, and installs `rpm` tooling on the Linux runner.
- CI (`.github/workflows/ci.yml`) is now blocking: typecheck, lint, formatting, tests and the
  production dependency audit (`npm audit --omit=dev --audit-level=high`) fail the build.
- `release.yml` is the only release workflow; electron-builder publishes directly instead of the
  archived `actions/create-release`. The tag must match the `package.json` version.
- GitHub Actions are pinned to commit SHAs on current major versions.
- Minimum Node version raised from 23 to 24 (`engines`, CI, README, BUILD).
- Dependabot checks npm weekly and groups minor and patch updates.
- `IMPROVEMENT_PLAN.md` and `QUICK_WINS_IMPLEMENTED.md` moved to `docs/`, with statuses corrected
  to match the project review (see `docs/specs/project-review-remediation.md`).

### Removed

- Boilerplate leftovers: the `init`, `create-renderer` and `integrate-renderer` scripts, the
  `packages/integrate-renderer` workspace, the `init-template-with-renderer` action and the
  `boilerplate-ci-entry`, `compile-and-test` and `deploy` workflows.
- The duplicated `build` block in `package.json` (`electron-builder.mjs` is the single source of truth).
- `.idea/` is no longer tracked and is git-ignored.

## Initial development (April 2025, `0.1.0` in package.json)

### Added

- Initial version: read, rename, reorder and delete JamMan Stereo patches from an SD card,
  with audio preview, backups (ZIP), playlists, TXT/PDF export and undo for reordering.

[Unreleased]: https://github.com/RenanDiaz/jamman-manager/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/RenanDiaz/jamman-manager/compare/v0.1.0-rc.1...v0.1.0
[0.1.0-rc.1]: https://github.com/RenanDiaz/jamman-manager/releases/tag/v0.1.0-rc.1
