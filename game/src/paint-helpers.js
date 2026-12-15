// Shared canvas painters: gears, clock faces, stars, wood and glass.
// Every helper is deterministic — the same inputs paint the same pixels,
// which is what keeps the two panels true twins.

export function roundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const r = clamp((n >> 16) + amount);
  const g = clamp(((n >> 8) & 0xff) + amount);
  const b = clamp((n & 0xff) + amount);
  return `rgb(${r},${g},${b})`;
}

export function verticalGradient(ctx, x, y, h, top, bottom) {
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  return grad;
}

export function glowDisc(ctx, x, y, r, color, alpha) {
  const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawGear(ctx, x, y, r, teeth, rotation, body, rim) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  const inner = r * 0.82;
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const step = (Math.PI * 2) / teeth;
    const pts = [
      [a, inner], [a + step * 0.28, inner], [a + step * 0.38, r],
      [a + step * 0.62, r], [a + step * 0.72, inner],
    ];
    for (const [ang, rad] of pts) {
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0 && ang === a && rad === inner) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, r * 0.045);
  ctx.strokeStyle = rim;
  ctx.stroke();
  // Cut-out ring and spokes so the wheel reads as cast metal, not a disc.
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2);
  ctx.fillStyle = shade(body.startsWith('#') ? body : '#8a6a3a', -34);
  ctx.fill();
  ctx.strokeStyle = rim;
  ctx.lineWidth = Math.max(1.2, r * 0.035);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2);
    ctx.lineTo(Math.cos(a) * r * 0.64, Math.sin(a) * r * 0.64);
    ctx.lineWidth = r * 0.11;
    ctx.strokeStyle = body;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.21, 0, Math.PI * 2);
  ctx.fillStyle = rim;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.09, 0, Math.PI * 2);
  ctx.fillStyle = '#2c2118';
  ctx.fill();
  ctx.restore();
}

export function drawClockFace(ctx, x, y, r, hourAngle, minuteAngle, face, rim, ink) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = rim;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.88, 0, Math.PI * 2);
  ctx.fillStyle = face;
  ctx.fill();
  ctx.strokeStyle = shade(rim.startsWith('#') ? rim : '#7a5233', -40);
  ctx.lineWidth = 1.4;
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const big = i % 3 === 0;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * (big ? 0.68 : 0.76), y + Math.sin(a) * r * (big ? 0.68 : 0.76));
    ctx.lineTo(x + Math.cos(a) * r * 0.84, y + Math.sin(a) * r * 0.84);
    ctx.lineWidth = big ? 3 : 1.6;
    ctx.strokeStyle = ink;
    ctx.stroke();
  }
  const hand = (angle, len, width) => {
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(angle) * r * 0.14, y - Math.sin(angle) * r * 0.14);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.strokeStyle = ink;
    ctx.stroke();
  };
  hand(hourAngle, r * 0.5, Math.max(3, r * 0.09));
  hand(minuteAngle, r * 0.74, Math.max(2, r * 0.06));
  ctx.beginPath();
  ctx.arc(x, y, r * 0.09, 0, Math.PI * 2);
  ctx.fillStyle = rim;
  ctx.fill();
  ctx.restore();
}

export function drawStar(ctx, x, y, r, color, rotation = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rotation + (i / 10) * Math.PI * 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

export function woodPanel(ctx, x, y, w, h, base, dark, grainSeed = 0) {
  ctx.fillStyle = verticalGradient(ctx, x, y, h, shade(base, 14), shade(base, -16));
  ctx.fillRect(x, y, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = dark;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1;
  for (let i = 0; i < Math.max(3, h / 16); i++) {
    const gy = y + ((i * 37 + grainSeed * 13) % Math.max(8, h));
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.bezierCurveTo(x + w * 0.3, gy + 3, x + w * 0.7, gy - 3, x + w, gy + 1);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x, y, w, h);
}

export function rivetRing(ctx, x, y, r, count, color) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(2, r * 0.035), 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px - 1, py - 1, Math.max(0.8, r * 0.014), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fill();
  }
}
