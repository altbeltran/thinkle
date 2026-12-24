/**
 * Puts many scenes into one: every picture of the village has its own little file with functions called `scene`,
 * `paint` and so on. For the film they get a prefix each, so that they can all stand in the same world.
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const art = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => readFile(path.join(art, file), 'utf8');

/** Keeps what holds for people (person = true) or for creatures. */
function choose(src, person) {
  const out = [];
  const stack = [];
  for (const line of src.split('\n')) {
    const s = line.trim();
    if (/^#ifn?def PERSON/.test(s)) stack.push(s.startsWith('#ifdef') === person);
    else if (/^#if/.test(s)) (stack.push(null), stack.every((v) => v !== false) && out.push(line));
    else if (s.startsWith('#else') && stack.at(-1) !== null) stack.push(!stack.pop());
    else if (s.startsWith('#endif')) {
      if (stack.pop() === null && stack.every((v) => v !== false)) out.push(line);
    } else if (stack.every((v) => v !== false)) out.push(line);
  }
  return out.join('\n');
}

/** Gives everything a file defines its own prefix. `level` is the name its LV gets. */
function own(prefix, src, level) {
  const names = new Set();
  for (const m of src.matchAll(/^(?:void|float|vec[234]|bool|int|mat2)\s+(\w+)\s*\(/gm)) names.add(m[1]);
  for (const m of src.matchAll(/^const\s+\w+\s+(\w+)/gm)) names.add(m[1]);
  for (const m of src.matchAll(/^\s*#define\s+(\w+)/gm)) names.add(m[1]);
  let out = src.replace(/\bLV\b/g, level);
  for (const n of names) out = out.replace(new RegExp(`\\b${n}\\b`, 'g'), `${prefix}_${n}`);
  return out;
}

/** The pictures show students from the front. The film also sees one from behind. */
const BACK_OF_HEAD = `float backOfHead(vec3 p) {
  float d = egg(p - vec3(0, 1.31, -.05), vec3(.505, .49, .465)); d = smax(d, p.z - .12, .08); d = smax(d, 1.08 - p.y, .08);
  for (int i = ZERO; i < 5; i++) { float a = 2.18 + float(i) * .48; d = smin(d, egg(rx(ry(p - vec3(sin(a) * .36, 1.08 - .03 * sin(float(i) * 1.57), cos(a) * .34), -a), .30), vec3(.12, .17, .09)), .09); }
  d = smin(d, egg(rz(p - vec3(-.12, 1.66, -.22), .5), vec3(.16, .20, .16)), .12); d = smin(d, egg(rz(p - vec3(.16, 1.62, -.26), -.6), vec3(.14, .19, .14)), .12);
  return d;
}`;

const SHARED_START = 'vec3 mirror(vec3 p)';

/** `cast`: which buildings, islands, creatures and people a shot needs. */
export async function world(cast) {
  const lib = (await read('lib.glsl'))
    .replace(/^uniform .*$/gm, '')
    .replace(/^out .*$/gm, '')
    .replace(/^const vec3 SUN.*$/gm, '')
    .replace('#define ZERO min(uPass, 0)', 'uniform int uZero;\n#define ZERO uZero\n#define uPass 0');
  const creature = await read('creature.glsl');
  const people = choose(creature, true);
  const beasts = choose(creature, false);
  // Shapes and eyes are the same for people and creatures, so they are only needed once.
  const shared = people
    .replace(/^#define (LOOK|SAD) .*$/gm, '')
    .replace(SHARED_START, `int CLV = 1;\n#define LOOK (CLV % 10)\n#define SAD (CLV > 10)\n${SHARED_START}`);
  const from = beasts.indexOf("// Every creature's file fills these in.");
  const mid = beasts.indexOf(SHARED_START);
  const face = beasts.indexOf('vec3 drawFace(');
  const rules = beasts.slice(from, mid) + beasts.slice(face);

  const parts = [lib, shared];
  for (const [prefix, file] of Object.entries(cast)) {
    let src = await read(`scenes/${file}.glsl`);
    if (file.startsWith('creatures/')) parts.push(own(prefix, `${rules}\n${src}`, 'CLV'));
    else {
      if (file === 'student') {
        // Hair and body together, without hats and glasses.
        const at = src.indexOf('void scene(vec3 p) {');
        const end = src.indexOf('vec4 paint(int m, vec3 p, vec3 n, vec3 own)');
        src = `${src.slice(0, at)}${BACK_OF_HEAD}\nvoid scene(vec3 p) { person(p); hair(p, 1); add(backOfHead(p), HAIR); }\n${src.slice(end)}`;
        const hats = src.indexOf('// The five petals');
        const book = src.indexOf('void book(vec3 p)');
        src = src.slice(0, hats) + src.slice(book);
        src = src.replace(/^ {2}if \(m == 7\d\).*$/gm, '');
      }
      parts.push(`int ${prefix}_LV = 1;`, own(prefix, src, `${prefix}_LV`));
    }
  }
  return parts.join('\n');
}
