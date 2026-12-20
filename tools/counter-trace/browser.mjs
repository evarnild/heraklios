// The browser half of the tool: Chromium (through Playwright, already a dev
// dependency) decodes the JPEG, rasterises SVG paths and encodes PNGs. All the
// arithmetic stays in the other modules, in plain Node, so it is unit-tested
// without a browser. A `file://` image only reaches a canvas when Chromium is
// allowed to read local files from a local page, hence the flag and the temp
// folder.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import url from 'node:url';

const require = createRequire(import.meta.url);

const bytesToBase64 = (bytes) => Buffer.from(bytes).toString('base64');

/** The pixels of a region of the scan: `{ width, height, data }` (RGBA bytes). */
async function readRegion(page, x, y, w, h) {
  const b64 = await page.evaluate(
    async ([rx, ry, rw, rh]) => {
      const img = new Image();
      img.src = 'scan.jpg';
      await img.decode();
      const c = document.createElement('canvas');
      c.width = rw;
      c.height = rh;
      const g = c.getContext('2d');
      g.drawImage(img, rx, ry, rw, rh, 0, 0, rw, rh);
      const bytes = g.getImageData(0, 0, rw, rh).data;
      let s = '';
      for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
      return btoa(s);
    },
    [x, y, w, h],
  );
  return { width: w, height: h, data: new Uint8Array(Buffer.from(b64, 'base64')) };
}

/**
 * Rasterises SVG path strings to 0/1 masks of `w` x `h`; each path is `{ d, sx, sy, tx, ty }`
 * (scale and move), filled evenodd. With a `width` above 0 (counter units, so scaled
 * with the path) it is stroked instead, with round caps and joins as the game draws it.
 */
async function rasterisePaths(page, paths, w, h) {
  const out = await page.evaluate(
    ([list, rw, rh]) =>
      list.map((p) => {
        const c = document.createElement('canvas');
        c.width = rw;
        c.height = rh;
        const g = c.getContext('2d');
        g.setTransform(p.sx, 0, 0, p.sy, p.tx, p.ty);
        g.fillStyle = '#000';
        if (p.width > 0) {
          g.strokeStyle = '#000';
          g.lineWidth = p.width;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          g.stroke(new Path2D(p.d));
        } else {
          g.fill(new Path2D(p.d), 'evenodd');
        }
        const px = g.getImageData(0, 0, rw, rh).data;
        const m = new Uint8Array(rw * rh);
        for (let i = 0; i < m.length; i++) m[i] = px[i * 4 + 3] >= 128 ? 1 : 0;
        let s = '';
        for (let i = 0; i < m.length; i += 8192) s += String.fromCharCode(...m.subarray(i, i + 8192));
        return btoa(s);
      }),
    [paths, w, h],
  );
  return out.map((s) => new Uint8Array(Buffer.from(s, 'base64')));
}

/** A PNG (bytes) from RGBA pixels, with text `labels` (`{ x, y, text }`) written over it. */
async function encodePng(page, width, height, rgba, labels, mime = 'image/png') {
  const b64 = await page.evaluate(
    ([rw, rh, enc, texts, type]) => {
      const bin = atob(enc);
      const bytes = new Uint8ClampedArray(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const c = document.createElement('canvas');
      c.width = rw;
      c.height = rh;
      const g = c.getContext('2d');
      g.putImageData(new ImageData(bytes, rw, rh), 0, 0);
      g.font = 'bold 16px sans-serif';
      for (const t of texts) {
        g.fillStyle = '#fff';
        g.fillRect(t.x - 2, t.y - 14, g.measureText(t.text).width + 4, 18);
        g.fillStyle = '#000';
        g.fillText(t.text, t.x, t.y);
      }
      return c.toDataURL(type, 0.8).split(',')[1];
    },
    [width, height, bytesToBase64(rgba), labels, mime],
  );
  return Buffer.from(b64, 'base64');
}

export async function openBrowser(scanPath) {
  const { chromium } = require('playwright');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'counter-trace-'));
  fs.copyFileSync(scanPath, path.join(dir, 'scan.jpg'));
  fs.writeFileSync(path.join(dir, 'page.html'), '<!doctype html><html><body></body></html>');
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage();
  await page.goto(url.pathToFileURL(path.join(dir, 'page.html')).href);
  return {
    region: (x, y, w, h) => readRegion(page, x, y, w, h),
    rasterise: (paths, w, h) => rasterisePaths(page, paths, w, h),
    png: (width, height, rgba, labels = []) => encodePng(page, width, height, rgba, labels),
    jpeg: (width, height, rgba) => encodePng(page, width, height, rgba, [], 'image/jpeg'),
    async close() {
      await browser.close();
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}
