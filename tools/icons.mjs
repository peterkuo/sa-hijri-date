// Geometric crescent & calendar frame mark for Saudi Hijri & Gregorian.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function inRoundedBox(nx, ny, halfW, halfH, r) {
  const qx = Math.abs(nx) - (halfW - r);
  const qy = Math.abs(ny) - (halfH - r);
  const dx = Math.max(qx, 0);
  const dy = Math.max(qy, 0);
  return Math.hypot(dx, dy) + Math.min(Math.max(qx, qy), 0) <= r;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const nx = (x + 0.5) / n - 0.5;
      const ny = (y + 0.5) / n - 0.5;

      // Outer rounded calendar frame + top binding tabs
      const outerBox = inRoundedBox(nx, ny - 0.03, 0.30, 0.27, 0.06);
      const innerBox = inRoundedBox(nx, ny - 0.04, 0.235, 0.20, 0.035);
      const leftPin = Math.abs(nx + 0.13) < 0.032 && ny > -0.31 && ny < -0.20;
      const rightPin = Math.abs(nx - 0.13) < 0.032 && ny > -0.31 && ny < -0.20;

      // Clean crescent inside calendar frame
      const dOuter = Math.hypot(nx + 0.02, ny - 0.045);
      const dCut = Math.hypot(nx - 0.055, ny - 0.015);
      const crescent = dOuter < 0.135 && dCut > 0.108;

      const ink = ((outerBox && !innerBox) || leftPin || rightPin || crescent);
      data.writeUIntBE(ink ? 0xf5f3ec : 0x1f4d3b, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
