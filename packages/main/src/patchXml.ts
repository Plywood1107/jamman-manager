/**
 * The XML the app writes for a patch (`patch.xml`) and a phrase (`phrase.xml`).
 * Shared by the local-folder handlers and the pedal over USB, so both write
 * exactly the same files.
 *
 * @module patchXml
 */
import type { PhraseForm } from '@app/preload/ipc-contract';

export type PatchXmlFields = {
  patchName: string;
  rhythmType: string;
  stopMode: string;
  settingsVersion: number;
  id: string;
  originId: string;
  /** The `device` attribute; anything that is not a plain name falls back to {@link DEFAULT_DEVICE}. */
  device?: string | null;
  /** The patch's `<Metadata>` element as it was read; anything unsafe is replaced by an empty one. */
  metadata?: string | null;
};

/**
 * What the JamMan Stereo writes in `device`. Other models write their own
 * (a JamMan Delay card's folder is `JamManDelay/`), so the app keeps whatever a
 * patch or its bank already uses and only falls back to this.
 */
export const DEFAULT_DEVICE = 'JamManStereo';

const DEVICE_RE = /^[A-Za-z0-9]{1,32}$/;
const PATCH_DEVICE_RE = /<JamManPatch\b[^>]*?\bdevice\s*=\s*(["'])([^"'<>]*)\1/;

/** A usable `device` value, or null. */
export function cleanDevice(device: unknown): string | null {
  return typeof device === 'string' && DEVICE_RE.test(device) ? device : null;
}

/** The `device` attribute of a patch.xml, or null when it has none or it is not a plain name. */
export function readPatchDevice(xml: string | Buffer): string | null {
  const match = PATCH_DEVICE_RE.exec(xml.toString());
  return match ? cleanDevice(match[2]) : null;
}

/** Text content with only the five XML entities and character references. */
const XML_TEXT = String.raw`(?:[^<>&]|&(?:amp|lt|gt|quot|apos|#\d{1,7}|#x[0-9A-Fa-f]{1,6});)*`;
/**
 * A `<Metadata>` element worth keeping: empty, or simple child elements with
 * text (`<Metadata><Author>DigiTech</Author></Metadata>` on factory patches).
 * Anything else (attributes, nesting, comments) is not copied.
 */
const METADATA_RE = new RegExp(
  String.raw`^<Metadata\s*/>$|^<Metadata>(?:\s*<([A-Za-z][\w.-]{0,63})>${XML_TEXT}</\1>)*\s*</Metadata>$`,
);
const PATCH_METADATA_RE = /<Metadata\s*\/>|<Metadata>[\s\S]*?<\/Metadata>/;
const MAX_METADATA_LENGTH = 4096;

/** A `<Metadata>` element that is safe to write back as-is, or null. */
export function cleanMetadata(metadata: unknown): string | null {
  return typeof metadata === 'string' &&
    metadata.length <= MAX_METADATA_LENGTH &&
    METADATA_RE.test(metadata)
    ? metadata
    : null;
}

/** The `<Metadata>` element of a patch.xml when it is safe to keep, else null. */
export function readPatchMetadata(xml: string | Buffer): string | null {
  const match = PATCH_METADATA_RE.exec(xml.toString());
  return match ? cleanMetadata(match[0]) : null;
}

/**
 * The device a bank folder's name implies: `JamManDelay` for `…/JamManDelay/`.
 * Null for any other name (a card picked at its root, a renamed copy).
 */
export function deviceFromFolderName(folder: string): string | null {
  const name =
    folder
      .replace(/[/\\]+$/, '')
      .split(/[/\\]/)
      .at(-1) ?? '';
  return /^JamMan[A-Za-z0-9]+$/.test(name) ? cleanDevice(name) : null;
}

/** Characters XML 1.0 cannot contain at all, not even escaped (control codes, lone surrogates, U+FFFE/F; the `u` flag keeps emoji pairs). */
// eslint-disable-next-line no-control-regex
const XML_ILLEGAL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uD800-\uDFFF\uFFFE\uFFFF]/gu;

/**
 * Makes user text safe inside an XML element: escapes `& < > " '` and drops the
 * characters XML 1.0 forbids. The parser decodes the five entities on read, so
 * write → read keeps the original text.
 */
export function escapeXml(text: string): string {
  return String(text)
    .replace(XML_ILLEGAL_CHARS, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildPatchXml(p: PatchXmlFields): string {
  return `
<?xml version="1.0" encoding="UTF-8" ?>
<JamManPatch xmlns="http://schemas.digitech.com/JamMan/Patch" device="${cleanDevice(p.device) ?? DEFAULT_DEVICE}" version="1">
  <PatchName>${escapeXml(p.patchName)}</PatchName>
  <RhythmType>${escapeXml(p.rhythmType)}</RhythmType>
  <StopMode>${escapeXml(p.stopMode)}</StopMode>
  <SettingsVersion>${escapeXml(String(p.settingsVersion))}</SettingsVersion>
  <ID>${escapeXml(p.id)}</ID>
  <OriginID>${escapeXml(p.originId)}</OriginID>
  ${cleanMetadata(p.metadata) ?? '<Metadata/>'}
</JamManPatch>`.trim();
}

export function buildPhraseXml(phrase: PhraseForm, id: string, originId: string): string {
  return `
<?xml version="1.0" encoding="UTF-8" ?>
<JamManPhrase xmlns="http://schemas.digitech.com/JamMan/Phrase" version="1">
  <BeatsPerMinute>${phrase.beatsPerMinute}</BeatsPerMinute>
  <BeatsPerMeasure>${phrase.beatsPerMeasure}</BeatsPerMeasure>
  <BpmValidated>0</BpmValidated>
  <IsLoop>${phrase.isLoop ? 1 : 0}</IsLoop>
  <IsReversed>${phrase.isReversed ? 1 : 0}</IsReversed>
  <SettingsVersion>1</SettingsVersion>
  <AudioVersion>1</AudioVersion>
  <ID>${escapeXml(id)}</ID>
  <OriginID>${escapeXml(originId)}</OriginID>
  <Metadata/>
</JamManPhrase>`.trim();
}
