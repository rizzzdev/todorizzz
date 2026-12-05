import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';

function createPng(width: number, height: number, getPixel: (x: number, y: number) => [number, number, number, number]): Buffer {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  function makeChunk(type: string, data: Buffer): Buffer {
    const len = data.length;
    const buf = Buffer.alloc(4 + 4 + len + 4);
    buf.writeUInt32BE(len, 0);
    buf.write(type, 4, 4, 'ascii');
    data.copy(buf, 8);
    let c = 0xffffffff;
    const crcBuf = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    for (let i = 0; i < crcBuf.length; i++) {
      c ^= crcBuf[i];
      for (let j = 0; j < 8; j++) {
        c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
      }
    }
    buf.writeUInt32BE((c ^ 0xffffffff) >>> 0, 8 + len);
    return buf;
  }

  const rawScanlines = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowOffset = y * (width * 4 + 1);
    rawScanlines[rowOffset] = 0; // Filter None
    for (let x = 0; x < width; x++) {
      const pxOffset = rowOffset + 1 + x * 4;
      const [r, g, b, a] = getPixel(x, y);
      rawScanlines[pxOffset] = r;
      rawScanlines[pxOffset + 1] = g;
      rawScanlines[pxOffset + 2] = b;
      rawScanlines[pxOffset + 3] = a;
    }
  }

  const idatData = zlib.deflateSync(rawScanlines, { level: 9 });
  const ihdrChunk = makeChunk('IHDR', ihdr);
  const idatChunk = makeChunk('IDAT', idatData);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

// Signed distance to rounded rectangle centered at (cx, cy)
function sdRoundedBox(px: number, py: number, cx: number, cy: number, bHalfW: number, bHalfH: number, r: number): number {
  const qx = Math.abs(px - cx) - bHalfW + r;
  const qy = Math.abs(py - cy) - bHalfH + r;
  const outX = Math.max(qx, 0);
  const outY = Math.max(qy, 0);
  const lenOut = Math.sqrt(outX * outX + outY * outY);
  const inD = Math.min(Math.max(qx, qy), 0);
  return lenOut + inD - r;
}

function renderBrandIcon(size: number): Buffer {
  const maroon = [123, 17, 36]; // #7b1124
  const white = [255, 255, 255];

  // Proportions matching 32x32:
  // Container: 0 to size with radius size * 0.22
  const bgRadius = size * 0.22;
  const bgHalf = size / 2;

  // Grid boxes: 4 quadrants
  // In 32x32: centers are at (10.5, 10.5), (21.5, 10.5), (10.5, 21.5), (21.5, 21.5)
  // Box outer size is 9x9 -> half size 4.5. Inner hole is 5x5 -> stroke thickness is 2.
  // Radius of box is 1.5.
  const scale = size / 32;
  const c1 = 10.5 * scale;
  const c2 = 21.5 * scale;
  const qHalf = 4.5 * scale;
  const qRadius = 1.5 * scale;
  const strokeHalf = 1.0 * scale;

  return createPng(size, size, (x, y) => {
    // Supersample 4x4 for smooth anti-aliasing
    let rAcc = 0, gAcc = 0, bAcc = 0, aAcc = 0;
    const samples = 4;
    for (let sy = 0; sy < samples; sy++) {
      for (let sx = 0; sx < samples; sx++) {
        const px = x + (sx + 0.5) / samples;
        const py = y + (sy + 0.5) / samples;

        // Check if inside rounded maroon badge
        const dBg = sdRoundedBox(px, py, bgHalf, bgHalf, bgHalf, bgHalf, bgRadius);
        if (dBg > 0.5) {
          continue; // outside
        }
        const bgAlpha = Math.max(0, Math.min(1, 0.5 - dBg));

        // Check distance to 4 quadrant hollow frames
        // Each quadrant frame distance: Math.abs(sdRoundedBox - (qHalf - strokeHalf)) - strokeHalf
        const qCenters = [
          [c1, c1],
          [c2, c1],
          [c1, c2],
          [c2, c2]
        ];

        let minFrameDist = Infinity;
        for (const [qcX, qcY] of qCenters) {
          // Distance to quadrant outline
          const dBox = sdRoundedBox(px, py, qcX, qcY, qHalf - strokeHalf, qHalf - strokeHalf, Math.max(0.5, qRadius - strokeHalf));
          const dFrame = Math.abs(dBox) - strokeHalf;
          if (dFrame < minFrameDist) {
            minFrameDist = dFrame;
          }
        }

        const whiteAlpha = Math.max(0, Math.min(1, 0.5 - minFrameDist));

        // Composite white over maroon
        const r = white[0] * whiteAlpha + maroon[0] * (1 - whiteAlpha);
        const g = white[1] * whiteAlpha + maroon[1] * (1 - whiteAlpha);
        const b = white[2] * whiteAlpha + maroon[2] * (1 - whiteAlpha);

        rAcc += r * bgAlpha;
        gAcc += g * bgAlpha;
        bAcc += b * bgAlpha;
        aAcc += bgAlpha;
      }
    }

    const total = samples * samples;
    const finalA = aAcc / total;
    if (finalA <= 0.001) {
      return [0, 0, 0, 0];
    }
    return [
      Math.round(rAcc / aAcc),
      Math.round(gAcc / aAcc),
      Math.round(bAcc / aAcc),
      Math.round(finalA * 255)
    ];
  });
}

function createIco(png32: Buffer): Buffer {
  // ICO header (6 bytes)
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // 1 = ICO
  header.writeUInt16LE(1, 4); // 1 image

  // Directory entry (16 bytes)
  const dir = Buffer.alloc(16);
  dir[0] = 32; // width
  dir[1] = 32; // height
  dir[2] = 0; // color palette
  dir[3] = 0; // reserved
  dir.writeUInt16LE(1, 4); // color planes
  dir.writeUInt16LE(32, 6); // bpp
  dir.writeUInt32LE(png32.length, 8); // size of image data
  dir.writeUInt32LE(6 + 16, 12); // offset

  return Buffer.concat([header, dir, png32]);
}

const staticDir = path.resolve('static');
const png32 = renderBrandIcon(32);
const png180 = renderBrandIcon(180);
const ico = createIco(png32);

fs.writeFileSync(path.join(staticDir, 'favicon.png'), png32);
fs.writeFileSync(path.join(staticDir, 'apple-touch-icon.png'), png180);
fs.writeFileSync(path.join(staticDir, 'favicon.ico'), ico);

console.log('Successfully generated favicon.png, apple-touch-icon.png, and favicon.ico');
