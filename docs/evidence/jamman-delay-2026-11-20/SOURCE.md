# JamMan Delay: patch.xml and phrase.xml

**What:** the `patch.xml` and `phrase.xml` of `Patch01` (a factory patch), read over USB from a real JamMan Delay at `/mnt/nandfs/JamManDelay/Patch01/`.

**Where from:** contributed by the GitHub user Plywood1107 on 20 Nov 2026 to [Suilui1/jamman-card-tool](https://github.com/Suilui1/jamman-card-tool) (issue #2) and published there in [`Belege/delay-2026-11-20-issue2/`](https://github.com/Suilui1/jamman-card-tool/tree/main/Belege/delay-2026-11-20-issue2). That project is MIT-licensed, © 2026 Hendrik Alfred Julius Krause. The files are copied unchanged. They hold no audio and no personal data.

**What it shows:**

- `patch.xml` has the same elements as a JamMan Stereo patch (`PatchName`, `RhythmType`, `StopMode`, `SettingsVersion`, `ID`, `Metadata`) and no `OriginID`. The root carries `device="JamManDelay"`, and `Metadata` holds `<Author>DigiTech</Author>`.
- `phrase.xml` has the same elements as a JamMan Stereo phrase. `BeatsPerMinute` is written with decimals (`100.000000000`).
- The pedal's bank folder is `JamManDelay`, and it speaks the same USB protocol (Greenglass) as the Stereo.

**What it does not show:**

- The Delay's USB product ID. The tool that read the files finds the port by name, not by ID.
- How the pedal behaves with patches JamMan Manager writes. Nobody has tested that yet.

Used by `packages/main/src/patchXml.test.ts`. See [docs/devices.md](../../devices.md).
