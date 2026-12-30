/** How long a WAV or an Ogg Vorbis file is, in seconds, read from its own pages. */
import { readFileSync } from 'node:fs';

export function audioSeconds(path) {
  const bytes = readFileSync(path);
  if (bytes.toString('latin1', 0, 4) === 'OggS') {
    // The sample position on the last page, over the rate in the first packet.
    if (bytes.toString('latin1', 29, 35) !== 'vorbis') throw new Error(`${path} is not Vorbis`);
    return Number(bytes.readBigInt64LE(bytes.lastIndexOf('OggS') + 6)) / bytes.readUInt32LE(40);
  }
  const byteRate = bytes.readUInt32LE(28);
  for (let at = 12; at < bytes.length - 8;) {
    const size = bytes.readUInt32LE(at + 4);
    if (bytes.toString('ascii', at, at + 4) === 'data') return size / byteRate;
    at += 8 + size + (size % 2);
  }
  throw new Error(`${path} has no data chunk`);
}
