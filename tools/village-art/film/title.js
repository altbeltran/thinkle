/** Draws the name of the game over the last shot: letters drop in, and the light becomes the dot of the i. */
function title(ctx, W, H, { t }) {
  const word = [...'Thınkle'];
  const size = W * 0.2;
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
  ctx.save();
  ctx.font = `${size}px Film`;
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  const gap = -size * 0.012;
  const wide = word.map((c) => ctx.measureText(c).width + gap);
  const all = wide.reduce((a, b) => a + b, 0) - gap;
  const base = H * 0.33;
  // The whole word shakes a little when the last letter lands.
  const hit = Math.max(0, t - 1.25);
  const shake = hit > 0 && hit < 0.5 ? Math.sin(hit * 70) * Math.exp(-hit * 9) * size * 0.05 : 0;
  let x = (W - all) / 2;
  const places = [];
  word.forEach((c, i) => {
    const s = clamp((t - 0.35 - i * 0.11) / 0.32);
    places.push({
      c,
      x: x + wide[i] / 2,
      s,
      big: s < 1 ? 2.4 - 1.4 * s * s : 1 + 0.1 * Math.sin(Math.min(1, (t - 0.67 - i * 0.11) / 0.3) * Math.PI),
    });
    x += wide[i];
  });
  const letter = (p, draw) => {
    if (p.s <= 0) return;
    ctx.save();
    ctx.globalAlpha = smooth(p.s * 1.6);
    ctx.translate(p.x, base + shake - size * 0.3);
    ctx.scale(p.big, p.big);
    ctx.translate(0, size * 0.3);
    ctx.textAlign = 'center';
    draw(p);
    ctx.restore();
  };
  const deep = size * 0.085;
  const steps = Math.ceil(deep);
  // A soft shadow, then the depth of the letters, their dark edge and their bright face
  ctx.shadowColor = 'rgba(30, 14, 80, 0.55)';
  ctx.shadowBlur = size * 0.16;
  ctx.shadowOffsetY = size * 0.1;
  for (const p of places)
    letter(p, () => ((ctx.lineWidth = size * 0.15), (ctx.strokeStyle = '#3B1F9E'), ctx.strokeText(p.c, 0, deep)));
  ctx.shadowColor = 'transparent';
  for (const p of places)
    letter(p, () => {
      ctx.lineWidth = size * 0.15;
      for (let k = steps; k >= 0; k--) {
        ctx.strokeStyle = k > steps * 0.5 ? '#3B1F9E' : '#4E2BC4';
        ctx.strokeText(p.c, 0, (deep * k) / steps);
      }
      ctx.strokeStyle = '#6B45E8';
      ctx.lineWidth = size * 0.095;
      ctx.strokeText(p.c, 0, 0);
    });
  places.forEach((p, i) =>
    letter(p, () => {
      const g = ctx.createLinearGradient(0, -size * 0.75, 0, size * 0.02);
      const colors = i < 5 ? ['#FFFFFF', '#FFF6DD', '#FFD98A'] : ['#FFD2D8', '#FF8C9C', '#F2506A'];
      colors.forEach((c, k) => g.addColorStop(k / 2, c));
      ctx.fillStyle = g;
      ctx.fillText(p.c, 0, 0);
    }),
  );
  // The light flies in and sits down as the dot of the i
  const dot = { x: places[2].x, y: base - size * 0.665 + shake };
  const f = smooth((t - 0.9) / 0.65);
  if (t > 0.9) {
    const from = { x: W * 1.1, y: H * 0.06 };
    const px = from.x + (dot.x - from.x) * f;
    const py = from.y + (dot.y - from.y) * f - Math.sin(f * Math.PI) * H * 0.05;
    const land = Math.exp(-(((t - 1.58) / 0.16) ** 2));
    const r = size * (0.115 + 0.05 * land);
    const glow = ctx.createRadialGradient(px, py, 0, px, py, r * (4 + 6 * land));
    glow.addColorStop(0, `rgba(255, 236, 170, ${0.75 + 0.2 * land})`);
    glow.addColorStop(1, 'rgba(255, 220, 120, 0)');
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = glow;
    ctx.fillRect(px - r * 12, py - r * 12, r * 24, r * 24);
    ctx.globalCompositeOperation = 'source-over';
    ctx.translate(px, py);
    ctx.rotate((1 - f) * -4 + 0.06 * Math.sin(t * 2.4));
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = (k * Math.PI) / 5 - Math.PI / 2;
      const d = k % 2 ? r * 0.56 : r * 1.12;
      ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    }
    ctx.closePath();
    ctx.lineWidth = size * 0.06;
    ctx.strokeStyle = '#4E2BC4';
    ctx.stroke();
    ctx.fillStyle = '#FFD23F';
    ctx.fill();
    ctx.lineWidth = size * 0.018;
    ctx.strokeStyle = '#FFF3BE';
    ctx.stroke();
  }
  ctx.restore();
  // What the game is about
  const words = ['Play.', 'Think.', 'Discover.'];
  ctx.save();
  ctx.font = `${W * 0.056}px FilmSmall`;
  ctx.textBaseline = 'alphabetic';
  const space = W * 0.018;
  const widths = words.map((w) => ctx.measureText(w).width);
  let at = (W - widths.reduce((a, b) => a + b, 0) - space * 2) / 2;
  words.forEach((w, i) => {
    const s = smooth((t - 1.9 - i * 0.28) / 0.3);
    ctx.globalAlpha = s;
    ctx.lineWidth = W * 0.014;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(59, 31, 158, 0.9)';
    ctx.strokeText(w, at, base + size * 0.44 + (1 - s) * size * 0.12);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(w, at, base + size * 0.44 + (1 - s) * size * 0.12);
    at += widths[i] + space;
  });
  ctx.restore();
}
