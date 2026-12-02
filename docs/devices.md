# Supported JamMan models

This page records what is **confirmed** about each JamMan model, and how. It only changes when evidence arrives: a test on a real pedal, or the files of a real card. A model that "should work the same" is listed as **assumed** until then.

To add a model or confirm something below, open a [device report](https://github.com/RenanDiaz/jamman-manager/issues/new?template=device_report.yml).

## Summary

| Model          | Bank folder    | Card layout and XML     | USB protocol            | Tested with this app                                      |
| -------------- | -------------- | ----------------------- | ----------------------- | --------------------------------------------------------- |
| JamMan Stereo  | `JamManStereo` | confirmed               | confirmed (`1210:0020`) | yes: card and USB, firmware 1.3 (2026-11-08)              |
| JamMan Delay   | `JamManDelay`  | confirmed (third party) | confirmed (`1210:0020`) | yes: USB, firmware 1.0 (2026-12-01); card reader untested |
| JamMan Solo XT | `JamManSoloXT` | confirmed (third party) | assumed                 | no                                                        |
| JamMan Solo HD | unknown        | unknown                 | unknown                 | no                                                        |

"Third party" means the evidence comes from another project, with its source linked below, not from a pedal tested with JamMan Manager.

## JamMan Stereo

- **Evidence:** this project's own pedal (firmware 1.3). Reading and writing were verified on the card and over USB; see [usb-protocol.md](usb-protocol.md).
- **USB:** vendor `0x1210`, product `0x0020`, CDC-ACM serial port, family ID `93` in `WhoAmI`.
- **Layout:** `JamManStereo/PatchNN/patch.xml`, `PatchNN/PhraseX/phrase.xml` and `phrase.wav` (44.1 kHz, 16-bit). The same layout is used in internal memory (`/mnt/nandfs/JamManStereo/`) and on the SD card (`/mnt/sdfs/JamManStereo/`).
- **Open:** the longest loop the pedal accepts. The app warns above 10 minutes, the Solo XT's limit (see below), but this is not confirmed for the Stereo.

## JamMan Delay

- **Evidence:** a factory patch's `patch.xml` and `phrase.xml`, read over USB from a real pedal, in [evidence/jamman-delay-2026-11-20/](evidence/jamman-delay-2026-11-20/SOURCE.md). The same contributor's folder listing over USB (13 patches, `Patch01/PhraseA/phrase.wav`) is recorded in [Suilui1/jamman-card-tool](https://github.com/Suilui1/jamman-card-tool#card-layout) (2026-11-23).
- **Layout:** same as the Stereo, with the bank folder `JamManDelay` and `device="JamManDelay"` in `patch.xml`. JamMan Manager keeps that value when it writes patches (#136).
- **USB:** confirmed by the reporter of [#136](https://github.com/RenanDiaz/jamman-manager/issues/136#issuecomment-7302828097) on a JamMan Delay with firmware 1.0 (2026-12-01), with this repository's `tools/greenglass.py info` and macOS System Information:
  - Same USB IDs as the Stereo: vendor `0x1210`, product `0x0020`.
  - `WhoAmI`: family ID `93`, device ID `4` (the Stereo is `3`), name `JamMan Delay`.
  - Banks: `/mnt/nandfs/JamManDelay/` (internal) and `/mnt/sdfs/JamManDelay/` (SD card).
- **Reports less than the Stereo.** `GetProperties` returns no free space or capacity (`KilobytesAvailableOn*`, `KilobytesCapacityOn*`), no live state (`CurrentBankAndPatch`, `DiskState`, `AudioIsDirty`, `SettingsAreDirty`) and no footswitch buttons (`Left/Middle/RightButtonCommand`). No notifications arrived when the port was opened. What that means in the app:
  - The pedal dialog says free space is not reported.
  - The app can't tell which patch is loaded, so it can't ask before changing that patch, and the pedal is never told to reload it. The dialog warns about this.
  - The footswitch buttons are fixed (manual: left undo/redo, middle reverse, right tempo), and setting one fails on the pedal ([reported](https://github.com/RenanDiaz/jamman-manager/issues/136#issuecomment-7303939841)). The dialog shows them as not changeable.
- **Tested with this app** by the same reporter on 2026-12-01, version with #149, over USB: the pedal dialog showed free space as not reported and the footswitch buttons as not changeable, and patches created with the app [played back on the pedal](https://github.com/RenanDiaz/jamman-manager/issues/136#issuecomment-7314571260).
- **Open:**
  - Writing patches with a card reader. The layout is the same as over USB, so it should work, but nobody has tried it.
  - Recovering a session cut off mid-request. The reporter's run of the hardware tests ([output](https://github.com/RenanDiaz/jamman-manager/issues/136#issuecomment-7314444700)) logged "resynced in 4.4 s" in `GreenglassClient.hardware.test.ts`, which cuts a request on purpose. The pedal then answered nothing, and the other hardware tests timed out on their first request. If the recovery that works on the Stereo fails on the Delay, a connection lost mid-transfer would need the pedal turned off and on again. Not confirmed: the order the test files ran in is unknown.

## JamMan Solo XT

- **Evidence:** the author of [Suilui1/jamman-card-tool](https://github.com/Suilui1/jamman-card-tool#card-layout) uses one daily. They report the layout as verified on hardware (2026-10-26).
- **Layout:** `JamManSoloXT/PatchNN/patch.xml` and `PatchNN/PhraseA/phrase.wav` and `phrase.xml`, with the same XML elements as the Stereo. Next to the bank folder, `JamManSoloXT.xml` holds the pedal's own settings. Leave it alone.
- **Loop length:** the Solo XT manual (p. 60) gives "Max. Individual Loop Time: 10 minutes". Longer loops appear on the card, but the pedal does not recognise them.
- **Open:** whether it speaks Greenglass over USB, and whether JamMan Manager reads and writes its cards correctly.

## JamMan Solo HD

Nothing is confirmed yet. A device report with its card's folder names and XML would be the first step.
