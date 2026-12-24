/**
 * Draws the village pictures: node tools/village-art/render.mjs [name ...] [--preview]
 *
 * Every picture is a small 3D scene written in GLSL (see scenes/). A hidden Chrome window renders it on the
 * graphics card at twice the size, shrinks it for smooth edges and hands back a WebP. Needs Chrome, no packages.
 * This runs on the computer only. The app ships the finished pictures from assets/images/world.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { openChrome } from './chrome.mjs';
import { NIGHT_DENSITY, PICTURES, SCALE } from './pictures.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const preview = args.includes('--preview');
const outArg = args.find((a) => a.startsWith('--out='))?.slice(6);
const names = args.filter((a) => !a.startsWith('--'));
const images = path.join(here, '../../assets/images');

const lib = await readFile(path.join(here, 'lib.glsl'), 'utf8');
const light = await readFile(path.join(here, 'light.glsl'), 'utf8');

/** Runs inside the hidden page. */
async function draw({ frag, w, h, ppu, center, level, layer, pass, quality, blur }) {
  const SS = 2;
  const W = w * SS,
    H = h * SS,
    T = 128;
  const gl = new OffscreenCanvas(T, T).getContext('webgl2', {
    premultipliedAlpha: false,
    powerPreference: 'high-performance',
  });
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  if (!gl) throw new Error('No WebGL: the graphics card was reset');
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0,1);}'));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = (n) => gl.getUniformLocation(prog, n);
  gl.uniform2f(u('uSize'), W, H);
  gl.uniform1f(u('uPpu'), ppu * SS);
  gl.uniform2f(u('uCenter'), center[0], center[1]);
  gl.uniform1i(u('uPass'), pass);
  gl.uniform1i(u('LV'), level);
  gl.uniform1i(u('uLayer'), layer);
  const big = new OffscreenCanvas(W, H);
  const ctx = big.getContext('2d');
  const buf = new Uint8ClampedArray(T * T * 4);
  // In tiles, so that no single draw keeps the graphics card busy for long.
  for (let y = 0; y < H; y += T)
    for (let x = 0; x < W; x += T) {
      gl.uniform2f(u('uTile'), x, H - y - T);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.readPixels(0, 0, T, T, gl.RGBA, gl.UNSIGNED_BYTE, buf);
      const img = new ImageData(T, T);
      for (let r = 0; r < T; r++) img.data.set(buf.subarray((T - 1 - r) * T * 4, (T - r) * T * 4), r * T * 4);
      ctx.putImageData(img, x, y);
    }
  if (gl.isContextLost()) throw new Error('The graphics card gave up on this picture');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  const small = new OffscreenCanvas(w, h);
  const c2 = small.getContext('2d');
  c2.imageSmoothingQuality = 'high';
  if (blur) {
    // Night light: a soft halo with the lit windows on top.
    c2.filter = `blur(${blur}px)`;
    c2.drawImage(big, 0, 0, w, h);
    c2.drawImage(big, 0, 0, w, h);
    c2.filter = 'none';
  }
  c2.drawImage(big, 0, 0, w, h);
  const blob = await small.convertToBlob({ type: 'image/webp', quality });
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(s);
}

const jobs = PICTURES.filter(
  (p) => names.length === 0 || names.some((n) => n === p.dir || p.name === n || p.name.startsWith(`${n}-`)),
);
if (!jobs.length) throw new Error(`No picture called ${names.join(', ')}`);
if (outArg) await mkdir(outArg, { recursive: true });
else
  for (const dir of new Set(jobs.map((p) => p.dir ?? 'world')))
    await mkdir(path.join(images, dir), { recursive: true });
// Pictures of the same scene share one page, so the scene is prepared once. Different scenes run side by side.
const sceneOf = (p) => `${p.scene}${p.part ?? ''}`;
const queue = [...new Set(jobs.map(sceneOf))];
const chrome = await openChrome();
const worker = async () => {
  for (let scene = queue.shift(); scene; scene = queue.shift()) {
    try {
      const page = await chrome.newPage();
      for (const p of jobs.filter((j) => sceneOf(j) === scene)) await drawPicture(page, p);
    } catch (e) {
      // One broken scene doesn't stop the others.
      console.error(`${scene}: ${e.message}`);
      process.exitCode = 1;
    }
  }
};
try {
  await Promise.all(Array.from({ length: 4 }, worker));
} finally {
  await chrome.close();
}

async function drawPicture(page, p) {
  const scene = await readFile(path.join(here, 'scenes', `${p.scene}.glsl`), 'utf8');
  const shared = p.shared ? await readFile(path.join(here, `${p.shared}.glsl`), 'utf8') : '';
  const elev = [p.elev && `ELEV ${p.elev.toFixed(4)}`, p.person && 'PERSON', p.part && `PART ${p.part}`]
    .filter(Boolean)
    .map((d) => `#define ${d}\n`)
    .join('');
  const frag = `#version 300 es\n${elev}${lib}\n${shared}\n${p.shadow ? `#define GROUND_SHADOW ${p.shadow.toFixed(2)}\n` : ''}${scene}\n${light}`;
  const base = { frag, center: p.center, level: p.level ?? 0, layer: p.layer ?? 0 };
  const sized = (density) => ({
    w: Math.round(p.w * density),
    h: Math.round(p.h * density),
    ppu: SCALE * (p.zoom ?? 1) * density,
  });
  const density = preview ? 1.5 : p.density;
  // Night pictures are soft glows, so they can be smaller and save memory on the phone.
  const nightDensity = Math.min(density, NIGHT_DENSITY);
  const layers = [{ file: p.name, pass: 0, quality: 0.9, blur: 0, ...sized(density) }];
  if (p.night)
    layers.push({ file: `${p.name}-night`, pass: 1, quality: 0.8, blur: 5 * nightDensity, ...sized(nightDensity) });
  for (const layer of layers) {
    const at = Date.now();
    const data = Buffer.from(await page.run(`(${draw})(${JSON.stringify({ ...base, ...layer })})`), 'base64');
    await writeFile(path.join(outArg ?? path.join(images, p.dir ?? 'world'), `${layer.file}.webp`), data);
    console.log(
      `${layer.file}.webp  ${layer.w}x${layer.h}  ${(data.length / 1024).toFixed(0)} KB  ${((Date.now() - at) / 1000).toFixed(1)} s`,
    );
  }
}
