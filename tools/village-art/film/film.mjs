/**
 * Makes the opening film: node tools/village-art/film/film.mjs [shot ...] [--stills=3] [--size=270x480] [--out=folder]
 *
 * Every frame is drawn by the graphics card from the same 3D models as the pictures in the game (see film.glsl).
 * shots.mjs says what happens. Finished frames stay in the output folder, so a stopped run goes on where it was:
 * delete a frame, or pass --again, to draw it anew. cut.mjs joins the frames and the sound into assets/video.
 */
import { Buffer } from 'node:buffer';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { openChrome } from '../chrome.mjs';
import { FPS, SHOTS } from './shots.mjs';
import { world } from './world.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const option = (name, or) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or;
const names = args.filter((a) => !a.startsWith('--'));
const [W, H] = option('size', '720x1280').split('x').map(Number);
const stills = Number(option('stills', 0));
const at = option('at');
const samples = Number(option('samples', stills || at ? 2 : 0));
const out = option('out', path.join(here, '../../../.film'));
const again = args.includes('--again');

const FILES = {
  castle: 'castle', academy: 'academy', arena: 'arena', island: 'island', islet: 'islet', hall: 'hall', garden: 'garden',
  sanctuary: 'sanctuary', decor: 'decor', mo: 'mo', student: 'student',
}; // prettier-ignore
const fileOf = (n) => FILES[n] ?? `creatures/${n}`;
/** Where a fixed thing stands, the box it fits in (half sizes) and its level. */
const vec = (v) => `vec3(${v.map((x) => x.toFixed(3)).join(', ')})`;
const PLACE = {
  island: { at: [0, 0, 0], mid: [0, -0.55, 0], half: [4.1, 2, 3.4] },
  castle: { at: [0, 0, -0.99], mid: [0, 1.6, 0], half: [1.5, 1.8, 1.5], level: 'int(uCastle + .5)' },
  academy: { at: [-2.43, 0, 1.05], mid: [0, 0.95, 0], half: [1.2, 1.05, 1.1], level: '4' },
  arena: { at: [2.43, 0, 1.05], mid: [0, 0.75, 0], half: [1.2, 0.9, 1.2] },
};

/** Writes the two functions that know which things are in this shot. */
function glue(shot) {
  const map = [];
  const paint = [];
  const things = [
    ...(shot.set ?? []).map((name) => ({ name, ...PLACE[name] })),
    ...(shot.far ?? []).flatMap(({ at: a, level, on }) => [
      { name: 'islet', at: a, mid: [0, -0.35, 0], half: [2, 1.6, 1.7], level: String(level) },
      ...(on ? [{ name: on, at: a, mid: [0, 0.8, 0], half: [1.1, 1, 1.1], level: '7' }] : []),
    ]),
    ...(shot.things ?? []),
  ];
  things.forEach((t, i) => {
    const id = 100 + i;
    const set = t.level ? `${t.name}_LV = ${t.level}; ` : '';
    const k = t.size ?? 1;
    const q = `(p - ${vec(t.at)}) / ${k.toFixed(3)}`;
    map.push(
      `  if (!awayBox(p, ${vec(t.at.map((v, j) => v + t.mid[j] * k))}, ${vec(t.half.map((v) => v * k))})) { begin(); ${set}${t.name}_scene(${q}); done(${id}, ${k.toFixed(3)}); }`,
    );
    paint.push(`  if (o == ${id}) { ${set}return ${t.name}_paint(m, ${q}, n); }`);
  });
  (shot.acts ?? []).forEach((name, i) => {
    const id = 20 + i;
    const look = `uAct[${i * 2 + 1}].w`;
    const person = name === 'mo' || name === 'student';
    // 100 and more: the same look, but scared
    const fear = `FEAR = ${look} > 99.; int look = int(${look} + .5) % 100;`;
    const set = `pose(${i}); ${person ? `${fear} CLV = 1; ${name}_LV = look;` : `${fear} CLV = look;`}`;
    const tall = name === 'student' ? 1.05 : name === 'fist' ? 0.6 : 0.85;
    const r = name === 'fist' ? 2.4 : name === 'key' ? 1.6 : 1.45;
    const draw = name === 'fist' ? 'fist(q)' : name === 'key' ? `keyShape(q, ${i % 4})` : `${name}_scene(q)`;
    map.push(
      `  if (uAct[${i * 2 + 1}].z > 0. && !away(p, uAct[${i * 2}].xyz + vec3(0, ${name === 'key' ? '0.' : tall.toFixed(2)}, 0) * uAct[${i * 2 + 1}].z, ${r.toFixed(2)} * uAct[${i * 2 + 1}].z)) { vec3 q = into(${i}, p); begin(); ${set} ${draw}; done(${id}, actK(${i})); }`,
    );
    const color =
      name === 'fist'
        ? // A look of 1: darker than the fog around it, so that you can see it coming
          `${look} > .5 ? vec4(mix(srgb(0x7F72BC), srgb(0x3B3170), smoothstep(.8, -.5, n.y)), .06) : muddleFog(p, n, 1.)`
        : name === 'key'
          ? 'vec4(baseColor(m), m == GOLD ? .12 : .8)'
          : name === 'student'
            ? 'student_paint(m, q, n, coat(m))'
            : name === 'muddle'
              ? 'great(m, q, n)'
              : `${name}_paint(m, q, n)`;
    paint.push(`  if (o == ${id}) { vec3 q = into(${i}, p); n = turned(${i}, n); ${set} return ${color}; }`);
  });
  if (shot.bits) {
    map.push(
      `  for (int i = ZERO; i < ${shot.bits}; i++) if (!away(p, uBit[i].xyz, .5)) { begin(); vec3 q = ry(rx(p - uBit[i].xyz, uBit[i].w), uBit[i].w * 1.7 + float(i)); piece(q, i); done(60, 1.); }`,
    );
    paint.push('  if (o == 60) return vec4(baseColor(m), 0.);');
  }
  const has = (n) => (shot.acts ?? []).includes(n);
  return `
bool awayBox(vec3 p, vec3 c, vec3 h) { float b = length(max(abs(p - c) - h, 0.)); if (b > gD) return true; if (b > .3) { gD = b; gB = true; return true; } return false; }
vec4 muddleFog(vec3 p, vec3 n, float gray) { vec3 c = mix(mix(srgb(0xD3DDF5), srgb(0x9CB0EA), smoothstep(.85, -.5, n.y)), mix(srgb(0xA29DB6), srgb(0x6A6390), smoothstep(.6, -.6, n.y)), gray); return vec4(c, 0.); }
${has('student') ? 'vec3 coat(int m) { int r = student_region(m); return r == 1 ? vec3(.62, .45, .38) : r == 2 ? vec3(.24, .28, .56) : r == 3 ? vec3(.62, .30, .46) : r == 5 ? vec3(.21, .16, .22) : vec3(.62, .34, .38); }' : ''}
${has('muddle') ? 'vec4 great(int m, vec3 p, vec3 n) { if (m == EYEW) return vec4(1., .66, .12, 1.); if (m == LID) return vec4(srgb(0x4A3F78), 0.); vec4 c = muddle_paint(m, p, n); if (m == SKIN) c.rgb = mix(srgb(0x8A80B4), srgb(0x4B4380), smoothstep(.7, -.5, n.y)); return c; }' : ''}
void world(vec3 p) {
  if (uSea.y > 0.) { float b = p.y - (uSea.x + uWall.w * 1.25 + uCanyon.y + uSea.y * .75); if (b > .5) { gD = b; gB = true; } else { gD = puffs(p); gM = FOG; gO = 1; } }
  ${shot.ring ? 'if (uRing2.x > 0.) { float d = ringD(p); if (d < gD) { gD = d; gM = FOG; gO = 2; gB = false; } }' : ''}
${map.join('\n')}
}
vec4 skin(int o, int m, vec3 p, inout vec3 n) {
  if (o == 1) return muddleFog(p, n, max(uSea.w, wallAt(p.xz)));
  if (o == 2) return muddleFog(p, n, uRing2.w);
${paint.join('\n')}
  return vec4(1., 0., 1., 0.);
}
`;
}

async function shader(shot) {
  const needs = [
    ...new Set([
      ...(shot.set ?? []),
      ...(shot.far ?? []).flatMap((f) => ['islet', ...(f.on ? [f.on] : [])]),
      ...(shot.things ?? []).map((t) => t.name),
      ...(shot.acts ?? []).filter((n) => n !== 'fist' && n !== 'key'),
    ]),
  ];
  let models = await world(Object.fromEntries(needs.map((n) => [n, fileOf(n)])));
  // Water falls and flags wave: the pictures stand still, the film doesn't.
  models = models
    .replace('noise(vec2(p.x * 26., p.y * 2.2))', 'noise(vec2(p.x * 26., p.y * 2.2 + uTime * 5.))')
    .replaceAll('sin(p.x * 14.) * .02', 'sin(p.x * 14. - uTime * 9.) * .03')
    .replaceAll('sin(q.x * 14.) * .02', 'sin(q.x * 14. - uTime * 9.) * .03')
    .replace(
      'rz(ry(s - vec3(.40, .62, -.14), .25), .18)',
      'rz(ry(s - vec3(.40, .62, -.14), .25), .18 + .55 * sin(uTime * 24.))',
    );
  // Wide eyes and a round mouth, for when it gets exciting
  models = models
    .replaceAll('m == SHINE ? 1. :', 'm == SHINE ? 1. : FEAR && m == EYEW ? .4 :')
    .replaceAll('vec3 c = m == SHINE ? vec3(1) :', 'vec3 c = m == SHINE || m == EYEW ? vec3(1) :')
    .replace(
      '  if (SAD) {\n    add(egg(q, vec3(r, r * 1.04, r * .62)), EYEW);',
      '  if (FEAR) { add(egg(q, vec3(r * 1.22, r * 1.36, r * .60)), EYEW); add(egg(q - vec3(0, 0, r * .44), vec3(r * .50, r * .56, r * .30)), BLACK); add(ball(q - vec3(-r * .18, r * .24, r * .70), r * .13), SHINE); return; }\n$&',
    )
    .replaceAll(
      '  float open = max(length(q * vec2(1., 1.08)) - .135,',
      '  if (FEAR) return mix(c, ink, soft(length((q - vec2(0, -.075)) * vec2(1., .78)) - .088, .008));\n$&',
    );
  // Feet that leave the ground, legs with knees, and arms that swing: see `runner` in shots.mjs
  const swap = (from, to) => {
    if (models.split(from).length !== 2 && needs.some((n) => to.includes(`/* ${n} */`) || to.includes('/* all */')))
      throw new Error(`The film can't find this part of a character any more: ${from}`);
    models = models.replace(from, () => to);
  };
  swap(
    'void feet(vec3 p, float x, float z, float r, int m) { add(egg(mirror(p) - vec3(x, r * .5, z), vec3(r, r * .55, r * 1.25)), m); }',
    `/* all */
// It bends at the knee when the foot is near, and stretches when it is far
void leg(vec3 p, vec3 hip, vec3 ankle, float r, float len, int m) {
  vec3 v = ankle - hip; float bend = .5 * sqrt(max(len * len - dot(v, v), 0.)); vec3 knee = (hip + ankle) * .5 + normalize(vec3(0, v.z, .001 - v.y)) * bend;
  add(smin(cap(p, hip, knee, r), cap(p, knee, ankle, r), r * .8), m);
}
void feet(vec3 p, float x, float z, float r, int m) {
  p = rx(p, -POSE.w);
  for (int i = ZERO; i < 2; i++) {
    float s = i == 0 ? -1. : 1.; vec4 f = i == 0 ? LEFT : RIGHT; vec3 c = vec3(x * s, r * .5, z * (1. - POSE.z)) + f.xyz;
    add(egg(rx(p - c, f.w), vec3(r, r * .55, r * 1.25)), m);
    if (POSE.z > 0.) leg(p, vec3(x * s * .9, .16, 0), c + vec3(0, r * .2, -r * .35), r * .40, .30, m);
  }
}`,
  );
  swap(
    '  add(cap(s, vec3(.20, .16, .02), vec3(.19, .50, 0), .062), mo_FOLD); add(egg(rx(s - vec3(.21, .10, .07), .25), vec3(.145, .095, .20)), GRAPE); add(box(rx(s - vec3(.21, .035, .085), .25), vec3(.13, .028, .19), .02), WHITE);',
    `/* mo */ vec3 u = rx(p, -POSE.w);
  for (int i = ZERO; i < 2; i++) {
    float d = i == 0 ? -1. : 1.; vec4 f = i == 0 ? LEFT : RIGHT; vec3 c = vec3(.21 * d, .10, .07 * (1. - POSE.z)) + f.xyz; vec3 q = rx(u - c, .25 * (1. - POSE.z) + f.w);
    leg(u, vec3(.19 * d, .50, 0), c + vec3(-.01 * d, .06, -.05), .062, mix(.36, .52, POSE.z), mo_FOLD);
    add(egg(q, vec3(.145, .095, .20)), GRAPE); add(box(q + vec3(0, .065, -.015), vec3(.13, .028, .19), .02), WHITE);
  }`,
  );
  models = models.replace(
    /  if \(mood == EXCITED\) \{ mo_hand\(s[\s\S]*?\n  else \{ mo_hand\(p[^\n]*\n/,
    `  vec3 a = vec3(-.60, .80, .08), b = vec3(-.82, .62, .18), c = vec3(.60, .86, .05), e2 = vec3(.86, 1.10, .10);
  if (mood == EXCITED) { a = vec3(-.60, .92, .05); b = vec3(-.84, 1.28, .10); c = vec3(.60, .92, .05); e2 = vec3(.84, 1.28, .10); }
  else if (mood == ENCOURAGING) { b = vec3(-.80, .58, .18); c = vec3(.60, .76, .12); e2 = vec3(.84, .84, .30); add(cap(p, vec3(.90, .92, .33), vec3(.88, 1.06, .33), .045), mo_BODY); }
  else if (mood == mo_LOST) { a = vec3(-.58, .74, .08); b = vec3(-.72, .46, .16); c = vec3(.58, .74, .08); e2 = vec3(.72, .46, .16); }
  else if (mood == CURIOUS) { b = vec3(-.80, .58, .18); c = vec3(.62, .66, .20); e2 = vec3(.40, .62, .62); }
  // Running: elbows in, and each arm forward with the other leg
  mo_hand(p, mix(a, vec3(-.60, .84, .05), POSE.z), mix(b, vec3(-.80 + .10 * abs(POSE.x), .74 + .14 * POSE.x, .12 + .36 * POSE.x), POSE.z));
  mo_hand(p, mix(c, vec3(.60, .84, .05), POSE.z), mix(e2, vec3(.80 - .10 * abs(POSE.y), .74 + .14 * POSE.y, .12 + .36 * POSE.y), POSE.z));
`,
  );
  if (needs.includes('mo') && !models.includes('e2 = vec3(.86')) throw new Error("The film can't find Mo's arms");
  swap(
    'add(egg(rz(s - vec3(.58, .58, .10), .45), vec3(.09, .17, .09)), SKIN2);',
    '/* tally */ add(egg(rz(rx(s - vec3(.58, .70, .08), -1.1 * POSE.z * (p.x < 0. ? POSE.x : POSE.y)) + vec3(0, .12, 0), .45), vec3(.09, .17, .09)), SKIN2);',
  );
  swap(
    'vec3 f = rz(ry(s - vec3(.60, .46, .04), .35), -1.15);',
    '/* splash */ vec3 f = rz(ry(rx(s - vec3(.60, .46, .04), -.9 * POSE.z * (p.x < 0. ? POSE.x : POSE.y)), .35), -1.15 + .35 * POSE.z);',
  );
  // Islands to run on have no plants on the side of the camera: on the right for look 9, on both sides for look 10
  models = models
    .replace(
      /bush\(p - vec3\(1\.34, 0, \.24\), \.8, LIME\); rock\(p - vec3\(1\.10, 0, \.74\), \.7\);/,
      'if (islet_LV < 9) { $& }',
    )
    .replace(/flower\(p - vec3\(-1\.02, 0, \.78\)[^\n]*?, WHITE\);/, 'if (islet_LV < 10) { $& }')
    .replace(/bush\(p - vec3\(-1\.30, 0, \.30\), \.9, LEAF\);/, 'if (islet_LV < 10) { $& }');
  const film = await readFile(path.join(here, 'film.glsl'), 'utf8');
  const [before, after] = film.split('void world(vec3 p);        // made by film.mjs for each shot');
  return `#version 300 es\nprecision highp float;\nuniform float uTime;\nbool FEAR = false;\nvec4 LEFT = vec4(0), RIGHT = vec4(0), POSE = vec4(0); // of whoever is being drawn: each foot, and the arms, how much it runs, how far it leans\n${models}\n${before}\nvoid world(vec3 p);\n${after}\n${glue(shot)}`;
}

/** Runs inside the hidden page, once for each shot. */
async function setup({ frag, finish, W, H, fonts, title }) {
  const canvas = new OffscreenCanvas(W, H);
  const gl = canvas.getContext('webgl2', {
    powerPreference: 'high-performance',
    antialias: false,
    preserveDrawingBuffer: true,
  });
  if (!gl) throw new Error('No WebGL: the graphics card was reset');
  gl.getExtension('EXT_color_buffer_float');
  const V = '#version 300 es\nin vec2 p;out vec2 vUv;void main(){vUv=p*.5+.5;gl_Position=vec4(p,0,1);}';
  const make = (src) => {
    const prog = gl.createProgram();
    const shaders = [
      [gl.VERTEX_SHADER, V],
      [gl.FRAGMENT_SHADER, src],
    ].map(([type, code]) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, code);
      gl.compileShader(s);
      gl.attachShader(prog, s);
      return s;
    });
    gl.bindAttribLocation(prog, 0, 'p');
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS))
      throw new Error(
        `${shaders.map((s) => gl.getShaderInfoLog(s)).join('\n')}\n${gl.getProgramInfoLog(prog)}`.slice(0, 3000),
      );
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i++) {
      const a = gl.getActiveUniform(prog, i);
      u[a.name.replace('[0]', '')] = { at: gl.getUniformLocation(prog, a.name), type: a.type, size: a.size };
    }
    return { prog, u };
  };
  const set = ({ u }, values) => {
    for (const [name, v] of Object.entries(values)) {
      const a = u[name];
      if (!a) continue;
      const list = Array.isArray(v) ? v.flat(Infinity) : [v];
      if (a.type === gl.INT || a.type === gl.SAMPLER_2D) gl.uniform1i(a.at, v);
      else if (a.type === gl.FLOAT) gl.uniform1fv(a.at, list);
      else if (a.type === gl.FLOAT_VEC2) gl.uniform2fv(a.at, list);
      else if (a.type === gl.FLOAT_VEC3) gl.uniform3fv(a.at, list);
      else gl.uniform4fv(a.at, list.slice(0, a.size * 4));
    }
  };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const target = (w, h) => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fb, w, h };
  };
  const scene = make(frag);
  const head =
    '#version 300 es\nprecision highp float;uniform sampler2D uTex;uniform vec2 uStep;uniform float uN;in vec2 vUv;out vec4 o;';
  const bright = make(
    `${head}void main(){vec3 c=vec3(0);for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)c+=min(texture(uTex,vUv+vec2(i,j)*uStep).rgb/uN,vec3(9.));c/=9.;float m=max(max(c.r,c.g),c.b);o=vec4(c*smoothstep(.95,2.2,m),1);}`,
  );
  const blur = make(
    `${head}void main(){vec3 c=texture(uTex,vUv).rgb*.196;c+=(texture(uTex,vUv+uStep*1.41).rgb+texture(uTex,vUv-uStep*1.41).rgb)*.297;c+=(texture(uTex,vUv+uStep*3.29).rgb+texture(uTex,vUv-uStep*3.29).rgb)*.095;c+=(texture(uTex,vUv+uStep*5.2).rgb+texture(uTex,vUv-uStep*5.2).rgb)*.010;o=vec4(c,1);}`,
  );
  const last = make(`#version 300 es\n${finish}`);
  const full = target(W, H);
  const q = (k) => [target(Math.ceil(W / k), Math.ceil(H / k)), target(Math.ceil(W / k), Math.ceil(H / k))];
  const levels = [q(4), q(8), q(16)];
  const pass = (p, to, tex, values) => {
    gl.useProgram(p.prog);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fb : null);
    gl.viewport(0, 0, to ? to.w : W, to ? to.h : H);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    set(p, values);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  for (const [name, data] of Object.entries(fonts)) {
    const font = new FontFace(
      name,
      Uint8Array.from(atob(data), (c) => c.charCodeAt(0)),
    );
    self.fonts?.add(await font.load());
    globalThis.document?.fonts.add(font);
  }
  const page = new OffscreenCanvas(W, H);
  const ctx = page.getContext('2d');
  const drawTitle = title ? (0, eval)(`(${title})`) : null;
  const wait = () => {
    // Lets the screen of the computer have its turn between two pieces of work.
    const px = new Uint8Array(4);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4));
    return px;
  };
  globalThis.frame = async ({ samples, look, tiles, quality, text }) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, full.fb);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.disable(gl.SCISSOR_TEST);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(scene.prog);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.enable(gl.SCISSOR_TEST);
    for (const values of samples) {
      set(scene, { uSize: [W, H], uZero: 0, ...values });
      for (let y = 0; y < H; y += tiles)
        for (let x = 0; x < W; x += tiles) {
          gl.scissor(x, y, tiles, tiles);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          wait();
          if (gl.isContextLost()) throw new Error(`The graphics card gave up at ${x}, ${y}`);
        }
    }
    gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.BLEND);
    let from = full.tex;
    levels.forEach(([a, b], i) => {
      if (i === 0) pass(bright, a, from, { uTex: 0, uStep: [1.3 / W, 1.3 / H], uN: samples.length });
      else pass(blur, a, from, { uTex: 0, uStep: [0, 0] });
      for (let k = 0; k < 2; k++) {
        pass(blur, b, a.tex, { uTex: 0, uStep: [1 / a.w, 0] });
        pass(blur, a, b.tex, { uTex: 0, uStep: [0, 1 / a.h] });
      }
      from = a.tex;
    });
    [levels[0][0], levels[1][0], levels[2][0]].forEach((l, i) => {
      gl.activeTexture(gl.TEXTURE1 + i);
      gl.bindTexture(gl.TEXTURE_2D, l.tex);
    });
    pass(last, null, full.tex, {
      uScene: 0,
      uBloom1: 1,
      uBloom2: 2,
      uBloom3: 3,
      uSize: [W, H],
      uN: samples.length,
      ...look,
    });
    if (gl.isContextLost()) throw new Error('The graphics card gave up on this frame');
    ctx.drawImage(canvas, 0, 0);
    if (drawTitle && text) drawTitle(ctx, W, H, text);
    const blob = await page.convertToBlob({ type: 'image/jpeg', quality });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let s = '';
    for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return btoa(s);
  };
  return true;
}

const halton = (i, b) => {
  let f = 1;
  let r = 0;
  for (let n = i + 1; n > 0; n = Math.floor(n / b)) r += (f /= b) * (n % b);
  return r;
};

const finish = await readFile(path.join(here, 'finish.glsl'), 'utf8');
const title = await readFile(path.join(here, 'title.js'), 'utf8').catch(() => '');
const font = async (f) =>
  (await readFile(path.join(here, '../../../node_modules/@expo-google-fonts/nunito', f))).toString('base64');
const fonts = {
  Film: await font('900Black/Nunito_900Black.ttf'),
  FilmSmall: await font('800ExtraBold/Nunito_800ExtraBold.ttf'),
};

const chrome = await openChrome(option('angle', 'vulkan'));
try {
  const queue = SHOTS.filter((s) => !names.length || names.includes(s.name));
  const worker = async () => {
    for (let shot = queue.shift(); shot; shot = queue.shift()) await film(shot);
  };
  await Promise.all(Array.from({ length: Number(option('workers', 1)) }, worker));
} finally {
  await chrome.close();
}

/** After the computer has slept, the graphics card never answers again. Better to stop than to wait for ever. */
async function inTime(drawn, name) {
  let timer;
  const late = new Promise((_, no) => {
    timer = setTimeout(
      () =>
        no(new Error(`${name}: no answer from the graphics card for 90 seconds. Run this again to go on from here.`)),
      90_000,
    );
  });
  return Promise.race([drawn, late]).finally(() => clearTimeout(timer));
}

async function film(shot) {
  const dir = path.join(out, shot.name);
  await mkdir(dir, { recursive: true });
  const total = Math.round(shot.length * FPS);
  const list = at
    ? at.split(',').map((s) => Math.min(total - 1, Math.round(Number(s) * FPS)))
    : stills
      ? Array.from({ length: stills }, (_, i) => Math.round(((i + 0.5) / stills) * total))
      : Array.from({ length: total }, (_, i) => i);
  const fileFor = (f) => path.join(dir, `${String(f).padStart(4, '0')}.jpg`);
  const todo = list.filter((f) => again || stills || at || !existsSync(fileFor(f)));
  if (!todo.length) return console.log(`${shot.name}: nothing to do`);
  const page = await chrome.newPage();
  let from = Date.now();
  await page.run(
    `(${setup})(${JSON.stringify({ frag: await shader(shot), finish, W, H, fonts, title: shot.title ? title : '' })})`,
  );
  console.log(`${shot.name}: ready in ${((Date.now() - from) / 1000).toFixed(1)} s`);
  from = Date.now();
  for (const f of todo) {
    const n = samples || shot.samples || 6;
    // The shutter is open for half of the time between two frames, so quick things blur as in a real film.
    const list2 = Array.from({ length: n }, (_, i) => {
      const t = (f + (n > 1 ? (i / n) * 0.42 : 0)) / FPS;
      const angle = i * 2.39996 + f;
      const r = Math.sqrt((i + 0.5) / n);
      const u = {
        uWall: [0, 1, 0, 0],
        uWallW: 1,
        uCanyon: [0, 0],
        uWave: [0, 0, 0, 0],
        uLamp: [0, 0, 0, 0],
        uFlash: 0,
        uEye: 0,
        uRingOpen: 0,
        ...shot.at(t),
      };
      u.uFeet = (u.uAct ?? []).flatMap((a) => a.feet);
      u.uPose = (u.uAct ?? []).map((a) => a.pose);
      const lens = u.lens ?? [0, 0];
      return {
        ...u,
        uTime: (shot.time?.(t) ?? t) + (shot.start ?? 0),
        uJit: [halton(i, 2) - 0.5, halton(i, 3) - 0.5],
        uLens: [Math.cos(angle) * r * lens[0], Math.sin(angle) * r * lens[0], lens[1]],
      };
    });
    const { look, text } = shot.at(f / FPS);
    const drawn = page.run(
      `frame(${JSON.stringify({ samples: list2, look: { uExpo: 0.8, uFade: 1, uWhite: 0, uSat: 1.12, uRays: [0, 0, 0], uTint: [1, 1, 1], uBloomK: 0.32, ...look }, tiles: Number(option('tiles', 90)), quality: 0.95, text })})`,
    );
    await writeFile(fileFor(f), Buffer.from(await inTime(drawn, shot.name), 'base64'));
  }
  console.log(`${shot.name}: ${todo.length} frames, ${((Date.now() - from) / 1000 / todo.length).toFixed(2)} s each`);
}
