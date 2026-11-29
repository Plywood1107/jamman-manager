/**
 * Serial-port transport for the JamMan, on top of the `serialport` package.
 *
 * The pedal is a USB CDC-ACM device; the baud rate is ignored by the hardware
 * but the port must be in raw mode, which `serialport` sets up. Every write
 * waits for `drain`: a frame that reaches the pedal only in part desyncs its
 * parser for good (see docs/usb-protocol.md).
 *
 * @module usb/serialTransport
 */
import { SerialPort } from 'serialport';
import type { GreenglassTransport } from './GreenglassClient.js';

/** Largest piece handed to the OS at once: well under the serial output queue (about 1 KB). */
export const WRITE_PIECE_BYTES = 512;

/** USB vendor ID of DigiTech: every JamMan reports it. */
export const JAMMAN_USB_VENDOR_ID = '1210';
/**
 * USB product ID of the JamMan Stereo. Other models (Delay, Solo XT) speak the
 * same protocol, but nobody has confirmed their product ID, so it only orders
 * the ports: the pedal's own `whoAmI` family check decides what is a JamMan.
 */
export const JAMMAN_USB_PRODUCT_ID = '0020';

export type SerialPortInfo = {
  path: string;
  vendorId?: string;
  productId?: string;
  serialNumber?: string;
};

export type ListPorts = () => Promise<SerialPortInfo[]>;

/**
 * On macOS each serial device has a `tty.*` node (blocks until carrier detect)
 * and a `cu.*` node (call-up, opens immediately). Prefer `cu.*`.
 */
export function preferCalloutDevice(path: string, platform: NodeJS.Platform = process.platform) {
  return platform === 'darwin' ? path.replace(/^\/dev\/tty\./, '/dev/cu.') : path;
}

/**
 * Serial ports that may be a JamMan: any DigiTech device (by USB vendor ID),
 * those with the JamMan Stereo's product ID first. Filtering by product ID
 * would miss a model whose ID differs; the connection checks the device family.
 */
export async function findJamManPorts(
  listPorts: ListPorts = () => SerialPort.list(),
  platform: NodeJS.Platform = process.platform,
): Promise<string[]> {
  const ports = await listPorts();
  const digitech = ports.filter(p => p.vendorId?.toLowerCase() === JAMMAN_USB_VENDOR_ID);
  const knownFirst = [
    ...digitech.filter(p => p.productId?.toLowerCase() === JAMMAN_USB_PRODUCT_ID),
    ...digitech.filter(p => p.productId?.toLowerCase() !== JAMMAN_USB_PRODUCT_ID),
  ];
  return [...new Set(knownFirst.map(p => preferCalloutDevice(p.path, platform)))];
}

/**
 * Another program holds the port. Each platform says it differently
 * (serialport's own wording):
 * - macOS and Linux: `Error: Resource busy, cannot open …` (EBUSY, the port is
 *   opened exclusively), or `Error Resource temporarily unavailable Cannot
 *   lock port` (another process holds its lock).
 * - Windows: `Opening COM3: Access denied`. A COM port has no per-user
 *   permissions, so it means another program has it open.
 */
function portIsBusy(message: string, platform: NodeJS.Platform): boolean {
  if (platform === 'win32') return /^Opening .*: Access denied/i.test(message);
  return /resource busy|EBUSY|cannot lock port/i.test(message);
}

/**
 * The error to show when a pedal's port cannot be opened, for the two cases
 * where the pedal is there but cannot be used:
 * - On Linux a serial port belongs to the `dialout` group (`uucp` on Arch),
 *   and a user outside it gets `Error: Permission denied, cannot open …`.
 * - Another program (DigiTech's JamManager, a serial terminal, another copy
 *   of this app such as a development build) has the port open.
 * Anything else is passed on as it is.
 */
export function explainOpenError(
  error: unknown,
  path: string,
  platform: NodeJS.Platform = process.platform,
): unknown {
  const message = error instanceof Error ? error.message : String(error);
  if (platform === 'linux' && /permission denied|EACCES/i.test(message)) {
    return new Error(
      `The JamMan is connected on ${path}, but this user is not allowed to use it. ` +
        'Add your user to the dialout group (sudo usermod -aG dialout $USER; on Arch, the group is uucp), ' +
        'then restart the computer.',
      { cause: error },
    );
  }
  if (portIsBusy(message, platform)) {
    return new Error(
      `The JamMan is connected on ${path}, but another program is using it. ` +
        "Close any other program that talks to the pedal (DigiTech's JamManager, a serial terminal, another copy of this app), then try again.",
      { cause: error },
    );
  }
  return error;
}

/** Opens a serial port and adapts it to `GreenglassTransport`. */
export async function openSerialTransport(path: string): Promise<GreenglassTransport> {
  const port = new SerialPort({ path, baudRate: 115200, autoOpen: false });
  await new Promise<void>((resolve, reject) =>
    port.open(error => (error ? reject(explainOpenError(error, path)) : resolve())),
  );

  let closed = false;
  const closeListeners: Array<(error?: Error) => void> = [];
  const notifyClose = (error?: Error) => {
    if (closed) return;
    closed = true;
    for (const listener of closeListeners) listener(error);
  };
  port.on('close', (error?: Error) => notifyClose(error ?? undefined));
  port.on('error', (error: Error) => notifyClose(error));

  return {
    write: async data => {
      // Piece by piece, each one transmitted before the next. A write larger
      // than the OS output queue is accepted only in part, and serialport then
      // waits for a "writable" event to send the rest; inside the app that
      // event was seen to never come, leaving a frame half sent for good (and
      // the pedal's parser waiting for the rest). Pieces that fit the queue
      // never take that path.
      for (let offset = 0; offset < data.length; offset += WRITE_PIECE_BYTES) {
        const piece = data.subarray(offset, offset + WRITE_PIECE_BYTES);
        await new Promise<void>((resolve, reject) => {
          port.write(piece, error => {
            if (error) {
              reject(error);
              return;
            }
            port.drain(drainError => (drainError ? reject(drainError) : resolve()));
          });
        });
      }
    },
    close: () =>
      new Promise<void>(resolve => {
        if (!port.isOpen) {
          notifyClose();
          resolve();
          return;
        }
        port.close(() => {
          notifyClose();
          resolve();
        });
      }),
    onData: listener => port.on('data', (chunk: Buffer) => listener(chunk)),
    onClose: listener => closeListeners.push(listener),
  };
}
