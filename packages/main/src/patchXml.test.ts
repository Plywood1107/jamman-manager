import { describe, expect, it } from 'vitest';
import {
  buildPatchXml,
  cleanDevice,
  DEFAULT_DEVICE,
  deviceFromFolderName,
  readPatchDevice,
} from './patchXml.js';

const fields = {
  patchName: 'Loop',
  rhythmType: 'Off',
  stopMode: 'StopInstantly',
  settingsVersion: 1,
  id: 'id',
  originId: 'origin',
};

describe('patch.xml device', () => {
  it('writes the given device, and the JamMan Stereo one without a usable value', () => {
    expect(readPatchDevice(buildPatchXml({ ...fields, device: 'JamManDelay' }))).toBe(
      'JamManDelay',
    );
    expect(readPatchDevice(buildPatchXml(fields))).toBe(DEFAULT_DEVICE);
    expect(readPatchDevice(buildPatchXml({ ...fields, device: null }))).toBe(DEFAULT_DEVICE);
    expect(buildPatchXml({ ...fields, device: '"><x y="' })).toContain(
      `device="${DEFAULT_DEVICE}"`,
    );
  });

  it('reads the device of a patch.xml, whatever the attribute order or quotes', () => {
    expect(
      readPatchDevice(
        `<?xml version="1.0"?><JamManPatch version="1" device='JamManDelay' xmlns="x"><PatchName>a</PatchName></JamManPatch>`,
      ),
    ).toBe('JamManDelay');
    expect(readPatchDevice(Buffer.from('<JamManPatch device="JamManStereo">'))).toBe(
      'JamManStereo',
    );
    expect(readPatchDevice('<JamManPatch version="1"><PatchName>a</PatchName></JamManPatch>')).toBe(
      null,
    );
    expect(readPatchDevice('<JamManPatch device="bad value">')).toBe(null);
    expect(readPatchDevice('<JamManPhrase device="JamManDelay">')).toBe(null);
  });

  it('only takes plain names', () => {
    expect(cleanDevice('JamManDelay')).toBe('JamManDelay');
    for (const bad of ['', 'a b', 'a"b', 'x'.repeat(33), 42, undefined]) {
      expect(cleanDevice(bad)).toBe(null);
    }
  });

  it('infers the device from a JamMan bank folder name only', () => {
    expect(deviceFromFolderName('/Volumes/JAMMAN/JamManDelay')).toBe('JamManDelay');
    expect(deviceFromFolderName('/mnt/sdfs/JamManDelay/')).toBe('JamManDelay');
    expect(deviceFromFolderName('E:\\JamManStereo\\')).toBe('JamManStereo');
    expect(deviceFromFolderName('/Volumes/JAMMAN')).toBe(null);
    expect(deviceFromFolderName('/Users/me/Backup')).toBe(null);
  });
});
