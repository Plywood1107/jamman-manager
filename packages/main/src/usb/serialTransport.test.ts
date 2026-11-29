import { describe, expect, it } from 'vitest';
import { findJamManPorts, type SerialPortInfo } from './serialTransport.js';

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
