import { describe, expect, it } from 'vitest';
import { explainOpenError, findJamManPorts, type SerialPortInfo } from './serialTransport.js';

const list = (ports: SerialPortInfo[]) => () => Promise.resolve(ports);

describe('findJamManPorts', () => {
  it('finds any DigiTech serial port, the JamMan Stereo product ID first', async () => {
    const ports = await findJamManPorts(
      list([
        { path: '/dev/ttyACM0', vendorId: '1210', productId: '0031' },
        { path: '/dev/ttyACM1', vendorId: '1210', productId: '0020' },
        { path: '/dev/ttyACM2', vendorId: '2341', productId: '0020' },
        { path: '/dev/ttyS0' },
      ]),
      'linux',
    );
    expect(ports).toEqual(['/dev/ttyACM1', '/dev/ttyACM0']);
  });

  it('compares IDs without case and prefers the call-out device on macOS', async () => {
    const ports = await findJamManPorts(
      list([
        { path: '/dev/tty.usbmodem101', vendorId: '1210', productId: '0020' },
        { path: '/dev/cu.usbmodem101', vendorId: '1210', productId: '0020' },
        { path: '/dev/tty.usbmodem201', vendorId: '1210', productId: '00AB' },
      ]),
      'darwin',
    );
    expect(ports).toEqual(['/dev/cu.usbmodem101', '/dev/cu.usbmodem201']);
  });
});

describe('explainOpenError', () => {
  // What serialport's Linux binding reports for EACCES.
  const denied = new Error('Error: Permission denied, cannot open /dev/ttyACM0');

  it('tells a Linux user without access to the port how to get it', () => {
    const explained = explainOpenError(denied, '/dev/ttyACM0', 'linux') as Error;
    expect(explained.message).toMatch(/connected on \/dev\/ttyACM0/);
    expect(explained.message).toMatch(/sudo usermod -aG dialout \$USER/);
    expect(explained.message).toMatch(/restart the computer/);
    expect(explained.cause).toBe(denied);
  });

  it('passes every other error on unchanged', () => {
    expect(explainOpenError(denied, '/dev/cu.usbmodem101', 'darwin')).toBe(denied);
    expect(explainOpenError(denied, 'COM3', 'win32')).toBe(denied);
    const busy = new Error('Error: Resource busy, cannot open /dev/ttyACM0');
    expect(explainOpenError(busy, '/dev/ttyACM0', 'linux')).toBe(busy);
  });
});
