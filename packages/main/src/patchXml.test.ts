import { describe, expect, it } from 'vitest';
import {
  buildPatchXml,
  cleanDevice,
  cleanMetadata,
  DEFAULT_DEVICE,
  deviceFromFolderName,
  readPatchDevice,
  readPatchMetadata,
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

describe('patch.xml metadata', () => {
  // A factory patch of a JamMan Delay (Belege of Suilui1/jamman-card-tool, MIT).
  const factory = `<?xml version="1.0" encoding="UTF-8" ?>
<JamManPatch xmlns="http://schemas.digitech.com/JamMan/Patch" device="JamManDelay" version="1">
  <PatchName>Rock</PatchName>
  <RhythmType>Silence</RhythmType>
  <StopMode>StopInstantly</StopMode>
  <SettingsVersion>0</SettingsVersion>
  <ID>bc3ab668-1dd2-11b2-bac8-fd6e1ab2266b</ID>
  <Metadata><Author>DigiTech</Author></Metadata>
</JamManPatch>`;

  it("keeps a factory patch's metadata through read and write", () => {
    const metadata = readPatchMetadata(factory);
    expect(metadata).toBe('<Metadata><Author>DigiTech</Author></Metadata>');
    const written = buildPatchXml({ ...fields, metadata });
    expect(written).toContain('<Metadata><Author>DigiTech</Author></Metadata>');
    expect(written).not.toContain('<Metadata/>');
  });

  it('writes an empty element without metadata worth keeping', () => {
    expect(buildPatchXml(fields)).toContain('<Metadata/>');
    expect(readPatchMetadata('<JamManPatch><PatchName>a</PatchName></JamManPatch>')).toBe(null);
    expect(readPatchMetadata('<JamManPatch><Metadata /></JamManPatch>')).toBe('<Metadata />');
  });

  it('only copies simple, well-formed metadata', () => {
    expect(
      cleanMetadata('<Metadata>\n  <Author>A &amp; B</Author>\n  <Tag>x</Tag>\n</Metadata>'),
    ).not.toBe(null);
    for (const bad of [
      '<Metadata><Author>a</Other></Metadata>',
      '<Metadata><Author a="1">x</Author></Metadata>',
      '<Metadata><A><B>x</B></A></Metadata>',
      '<Metadata><!-- x --></Metadata>',
      '<Metadata><Author>a & b</Author></Metadata>',
      '<Metadata></Metadata><PatchName>evil</PatchName><Metadata/>',
      `<Metadata><A>${'x'.repeat(5000)}</A></Metadata>`,
      42,
    ]) {
      expect(cleanMetadata(bad)).toBe(null);
      expect(buildPatchXml({ ...fields, metadata: bad as string })).toContain('<Metadata/>');
    }
  });
});
