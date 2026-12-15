// Paints one workshop panel on canvas. The left twin and the right twin run
// through this exact code; the right one additionally applies the scene's
// planted differences, element by element, so nothing else can drift.
import { PANEL_W, PANEL_H, SHELF_BOARDS, mulberry32 } from './room-layout.js';
import {
  roundedRect, shade, verticalGradient, glowDisc,
  drawGear, drawClockFace, drawStar, woodPanel, rivetRing,
} from './paint-helpers.js';

export function drawScene(ctx, scene, layout, variant, timeMs = 0) {
  const pal = scene.palette;
  const diffs = new Map();
  if (variant === 'right') {
    for (const d of scene.diffs) diffs.set(d.element, d);
  }
  const diffOn = (element) => diffs.get(element) ?? null;
  // The base (left) value of a text difference is its `from`; the twin shows `to`.
  const baseDiff = (element) => scene.diffs.find((d) => d.element === element) ?? null;
  const textFor = (element, fallback) => {
    const d = baseDiff(element);
    if (!d || d.kind !== 'text') return fallback;
    return variant === 'right' ? d.to : d.from;
  };

  paintRoomShell(ctx, scene, pal);
  paintWindow(ctx, scene, pal, diffOn, variant);
  paintBunting(ctx, pal, diffOn('bunting'));
  paintLamp(ctx, 126, pal, diffOn('lamp-0'), timeMs);
  paintLamp(ctx, 674, pal, diffOn('lamp-1'), timeMs + 700);
  paintWallClock(ctx, 248, 104, scene, pal, diffOn('clock-0'), 0);
  paintWallClock(ctx, 552, 104, scene, pal, diffOn('clock-1'), 1);
  paintPoster(ctx, 248, 216, pal, diffOn('poster-0'), textFor('poster-0', 'GEARS'), 'gear');
  paintPoster(ctx, 552, 216, pal, diffOn('poster-1'), textFor('poster-1', 'COMET'), 'comet');
  paintWallGear(ctx, 248, 320, pal, diffOn('gear-0'), timeMs, 1);
  paintWallGear(ctx, 552, 320, pal, diffOn('gear-1'), timeMs, -1);
  paintShelves(ctx, scene, layout, pal, diffOn);
  paintCenterpiece(ctx, scene, pal, diffOn, timeMs);
  paintGlobe(ctx, pal, diffOn('globe'));
  if (!diffOn('hourglass') || diffOn('hourglass').kind !== 'vanish') {
    paintHourglass(ctx, pal, diffOn('hourglass'));
  } else {
    paintHourglassStand(ctx, pal);
  }
  paintRug(ctx, pal, diffOn('rug'));
  paintBench(ctx, scene, pal, diffOn, timeMs);
  paintPlant(ctx, pal, diffOn('plant'));
  paintCrate(ctx, 640, 484, 72, 68, pal, textFor('crate-0', 'SPRINGS'));
  paintCrate(ctx, 700, 432, 54, 52, pal, textFor('crate-1', 'MOORES'));
  paintCat(ctx, pal, diffOn('cat'), timeMs);
  paintVignette(ctx);
}

function paintRoomShell(ctx, scene, pal) {
  ctx.fillStyle = verticalGradient(ctx, 0, 0, 462, pal.wall, pal.wallDeep);
  ctx.fillRect(0, 0, PANEL_W, 462);
  // Diamond wallpaper, faint enough to study but never to fight the hunt.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,235,200,0.055)';
  ctx.lineWidth = 1;
  for (let x = -PANEL_H; x < PANEL_W; x += 44) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 462, 462);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 462, 0);
    ctx.lineTo(x, 462);
    ctx.stroke();
  }
  ctx.restore();
  // Wainscot rail and skirting.
  ctx.fillStyle = shade(pal.woodDark, -6);
  ctx.fillRect(0, 438, PANEL_W, 10);
  ctx.fillStyle = shade(pal.wood, 10);
  ctx.fillRect(0, 438, PANEL_W, 3);
  ctx.fillStyle = pal.woodDark;
  ctx.fillRect(0, 448, PANEL_W, 14);
  // Floorboards running away from the viewer.
  ctx.fillStyle = verticalGradient(ctx, 0, 462, 138, shade(pal.floor, 12), shade(pal.floor, -22));
  ctx.fillRect(0, 462, PANEL_W, PANEL_H - 462);
  ctx.strokeStyle = pal.floorLine;
  ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    const x = i * 80;
    ctx.beginPath();
    ctx.moveTo(400 + (x - 400) * 0.72, 462);
    ctx.lineTo(x + (x - 400) * 0.18, PANEL_H);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.5;
  for (const y of [486, 516, 552]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(PANEL_W, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Warm pool of lamplight in the middle of the room.
  glowDisc(ctx, 400, 330, 380, 'rgba(255,190,110,0.55)', 0.16);
}

function windowPath(ctx, win) {
  ctx.beginPath();
  if (win.shape === 'round') {
    ctx.arc(win.x + win.w / 2, win.y + win.h / 2, win.w / 2, 0, Math.PI * 2);
  } else if (win.shape === 'arch') {
    const r = win.w / 2;
    ctx.moveTo(win.x, win.y + win.h);
    ctx.lineTo(win.x, win.y + r);
    ctx.arc(win.x + r, win.y + r, r, Math.PI, 0);
    ctx.lineTo(win.x + win.w, win.y + win.h);
    ctx.closePath();
  } else {
    roundedRect(ctx, win.x, win.y, win.w, win.h, 12);
  }
}

function paintWindow(ctx, scene, pal, diffOn, variant) {
  const win = scene.window;
  const rng = mulberry32(scene.seed * 7 + 5);
  ctx.save();
  windowPath(ctx, win);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, win.y, 0, win.y + win.h);
  sky.addColorStop(0, pal.sky);
  sky.addColorStop(0.72, shade(pal.sky, 26));
  sky.addColorStop(1, pal.skyGlow);
  ctx.fillStyle = sky;
  ctx.fillRect(win.x - 4, win.y - 4, win.w + 8, win.h + 8);
  // Star cluster near the top-left anchor carries the count difference.
  const starDiff = diffOn('window-stars');
  const cluster = 6 + (starDiff ? starDiff.delta : 0);
  const clusterSpots = [
    [0.16, 0.14], [0.3, 0.24], [0.1, 0.34], [0.38, 0.1], [0.24, 0.42],
    [0.44, 0.3], [0.06, 0.2], [0.34, 0.46], [0.5, 0.18],
  ];
  for (let i = 0; i < Math.max(0, cluster); i++) {
    const [fx, fy] = clusterSpots[i % clusterSpots.length];
    drawStar(ctx, win.x + fx * win.w, win.y + fy * win.h, 4.6, '#ffe9b0');
  }
  for (let i = 0; i < 26; i++) {
    const sx = win.x + rng() * win.w;
    const sy = win.y + rng() * win.h * 0.62;
    ctx.globalAlpha = 0.35 + rng() * 0.6;
    ctx.fillStyle = '#fff3cf';
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Moon, full on the left twin; the phase difference bites a crescent out.
  const moonX = win.x + win.w - 44;
  const moonY = win.y + 50;
  glowDisc(ctx, moonX, moonY, 52, 'rgba(255,236,180,0.8)', 0.5);
  ctx.beginPath();
  ctx.arc(moonX, moonY, 25, 0, Math.PI * 2);
  ctx.fillStyle = '#f7e7bb';
  ctx.fill();
  ctx.fillStyle = 'rgba(190,160,105,0.5)';
  for (const [dx, dy, r] of [[-8, -6, 5], [7, 4, 4], [-2, 11, 3.4], [11, -10, 3]]) {
    ctx.beginPath();
    ctx.arc(moonX + dx, moonY + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (diffOn('window-moon')) {
    ctx.beginPath();
    ctx.arc(moonX + 15, moonY - 6, 21, 0, Math.PI * 2);
    ctx.fillStyle = pal.sky;
    ctx.fill();
  }
  // Rooftops with lit windows along the sill.
  ctx.fillStyle = shade(pal.sky, -34);
  const baseY = win.y + win.h;
  const roofs = [[0, 0.24, 0.3], [0.26, 0.36, 0.26], [0.5, 0.2, 0.3], [0.76, 0.3, 0.28]];
  for (const [fx, fh, fw] of roofs) {
    const rx = win.x + fx * win.w;
    const rw = fw * win.w;
    const rh = fh * win.h;
    ctx.beginPath();
    ctx.moveTo(rx, baseY);
    ctx.lineTo(rx, baseY - rh * 0.72);
    ctx.lineTo(rx + rw / 2, baseY - rh);
    ctx.lineTo(rx + rw, baseY - rh * 0.72);
    ctx.lineTo(rx + rw, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd98a';
    for (let wy = 0; wy < 2; wy++) {
      for (let wx = 0; wx < 2; wx++) {
        if (rng() > 0.4) ctx.fillRect(rx + rw * (0.24 + wx * 0.36), baseY - rh * (0.52 - wy * 0.26), 6, 8);
      }
    }
    ctx.fillStyle = shade(pal.sky, -34);
  }
  ctx.restore();
  // Frame, mullions and sill.
  windowPath(ctx, win);
  ctx.lineWidth = 9;
  ctx.strokeStyle = pal.woodDark;
  ctx.stroke();
  windowPath(ctx, win);
  ctx.lineWidth = 3;
  ctx.strokeStyle = shade(pal.wood, 26);
  ctx.stroke();
  ctx.strokeStyle = pal.woodDark;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(win.x + win.w / 2, win.y + 4);
  ctx.lineTo(win.x + win.w / 2, win.y + win.h - 2);
  ctx.moveTo(win.x + 4, win.y + win.h * 0.52);
  ctx.lineTo(win.x + win.w - 4, win.y + win.h * 0.52);
  ctx.stroke();
  if (win.shape !== 'round') {
    woodPanel(ctx, win.x - 10, win.y + win.h, win.w + 20, 12, pal.wood, pal.woodDark, 3);
    paintCurtains(ctx, scene, pal, diffOn('curtain'));
  }
}

function paintCurtains(ctx, scene, pal, curtainDiff) {
  const win = scene.window;
  const color = curtainDiff ? curtainDiff.color : pal.curtain;
  for (const side of [0, 1]) {
    const cx = side === 0 ? win.x + 2 : win.x + win.w - 2;
    const dir = side === 0 ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(cx, win.y + 6);
    ctx.bezierCurveTo(
      cx + dir * 34, win.y + win.h * 0.3,
      cx + dir * 12, win.y + win.h * 0.62,
      cx + dir * 26, win.y + win.h * 0.96,
    );
    ctx.lineTo(cx, win.y + win.h * 0.96);
    ctx.closePath();
    ctx.fillStyle = verticalGradient(ctx, cx, win.y, win.h, shade(color, 18), shade(color, -30));
    ctx.fill();
    ctx.strokeStyle = shade(color, -44);
    ctx.lineWidth = 2;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * i * 7, win.y + 14);
      ctx.bezierCurveTo(
        cx + dir * (12 + i * 6), win.y + win.h * 0.4,
        cx + dir * i * 5, win.y + win.h * 0.7,
        cx + dir * (8 + i * 5), win.y + win.h * 0.94,
      );
      ctx.stroke();
    }
    // Tie-back tassel.
    ctx.beginPath();
    ctx.arc(cx + dir * 16, win.y + win.h * 0.62, 5, 0, Math.PI * 2);
    ctx.fillStyle = pal.accent;
    ctx.fill();
  }
  // Pelmet across the top.
  ctx.fillStyle = shade(color, -12);
  roundedRect(ctx, win.x - 6, win.y - 4, win.w + 12, 20, 8);
  ctx.fill();
  ctx.fillStyle = pal.accent;
  for (let x = win.x + 8; x < win.x + win.w; x += 18) {
    ctx.beginPath();
    ctx.arc(x, win.y + 16, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintBunting(ctx, pal, buntingDiff) {
  const flags = 9 + (buntingDiff ? buntingDiff.delta : 0);
  const colors = [pal.accent, pal.accent2, '#b56b7d', '#7d9ec7'];
  ctx.strokeStyle = 'rgba(240,220,180,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(210, 8);
  ctx.quadraticCurveTo(400, 52, 590, 8);
  ctx.stroke();
  for (let i = 0; i < flags; i++) {
    const t = flags === 1 ? 0.5 : 0.06 + (i / (flags - 1)) * 0.88;
    const x = 210 + (590 - 210) * t;
    const y = 8 + 2 * (1 - t) * t * 44;
    ctx.beginPath();
    ctx.moveTo(x - 13, y);
    ctx.lineTo(x + 13, y);
    ctx.lineTo(x, y + 26);
    ctx.closePath();
    ctx.fillStyle = colors[i % colors.length];
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function paintLamp(ctx, x, pal, lampDiff, timeMs) {
  const dark = lampDiff && lampDiff.kind === 'glow';
  const shadeColor = lampDiff && lampDiff.kind === 'recolor' ? lampDiff.color : pal.accent2;
  ctx.strokeStyle = '#241a12';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, 0);
  ctx.lineTo(x, 52);
  ctx.stroke();
  if (!dark) {
    const flicker = 0.9 + Math.sin(timeMs / 340 + x) * 0.05;
    glowDisc(ctx, x, 92, 96, 'rgba(255,196,110,0.85)', 0.42 * flicker);
  }
  ctx.beginPath();
  ctx.moveTo(x - 30, 92);
  ctx.lineTo(x - 13, 52);
  ctx.lineTo(x + 13, 52);
  ctx.lineTo(x + 30, 92);
  ctx.closePath();
  ctx.fillStyle = verticalGradient(ctx, x, 52, 40, shade(shadeColor, 30), shade(shadeColor, -26));
  ctx.fill();
  ctx.strokeStyle = shade(shadeColor, -52);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, 92, 30, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = dark ? '#3a332a' : '#ffe2a8';
  ctx.fill();
  if (!dark) {
    ctx.beginPath();
    ctx.arc(x, 96, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#fff3cf';
    ctx.fill();
  }
}

function paintWallClock(ctx, x, y, scene, pal, clockDiff, index) {
  const baseMinute = -Math.PI / 2 + (scene.seed % 5) * 0.7 + index * 1.9;
  const delta = clockDiff && clockDiff.kind === 'angle' ? clockDiff.delta : 0;
  const face = clockDiff && clockDiff.kind === 'recolor' ? clockDiff.color : pal.paper;
  glowDisc(ctx, x, y, 52, 'rgba(0,0,0,0.6)', 0.28);
  drawClockFace(ctx, x, y, 37, baseMinute * 0.32 + index, baseMinute + delta, face, pal.wood, '#33241a');
  // Little pendulum slot under the case.
  ctx.fillStyle = pal.woodDark;
  roundedRect(ctx, x - 9, y + 36, 18, 22, 5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y + 50, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = pal.accent;
  ctx.fill();
}

function paintPoster(ctx, x, y, pal, posterDiff, caption, motif) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(x < 400 ? -0.02 : 0.02);
  woodPanel(ctx, -34, -44, 68, 88, pal.wood, pal.woodDark, x);
  ctx.fillStyle = pal.paper;
  ctx.fillRect(-28, -38, 56, 76);
  ctx.strokeStyle = 'rgba(90,64,40,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(-28, -38, 56, 76);
  if (motif === 'gear') {
    drawGear(ctx, 0, -12, 19, 9, 0.4, '#a87c46', '#6e4f26');
    drawGear(ctx, 15, 8, 11, 7, 1.1, '#7d9ec7', '#4a6285');
  } else {
    ctx.beginPath();
    ctx.arc(-8, -18, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#7d9ec7';
    ctx.fill();
    ctx.strokeStyle = 'rgba(70,90,140,0.75)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-2 + i * 3, -12 + i * 5);
      ctx.quadraticCurveTo(14, -4 + i * 6, 24, 6 + i * 7);
      ctx.stroke();
    }
    drawStar(ctx, 16, -26, 5, '#c9a86a');
    drawStar(ctx, -20, 6, 4, '#c9a86a');
  }
  if (posterDiff && posterDiff.kind === 'symbol') {
    drawStar(ctx, 20, -30, 8, '#c73e4e');
  }
  ctx.fillStyle = '#4a3520';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(caption, 0, 32);
  ctx.restore();
}

function paintWallGear(ctx, x, y, pal, gearDiff, timeMs, direction) {
  const teeth = 11 + (gearDiff ? gearDiff.delta : 0);
  glowDisc(ctx, x, y, 48, 'rgba(0,0,0,0.55)', 0.3);
  drawGear(ctx, x, y, 35, teeth, direction * timeMs / 9000, '#b0824a', '#6e4f26');
  drawGear(ctx, x + direction * 30, y + 26, 17, 8, -direction * timeMs / 6000, pal.accent2, shade(pal.accent2, -50));
}

function paintShelves(ctx, scene, layout, pal, diffOn) {
  for (const unit of layout.shelfUnits) {
    // Uprights and a cornice so the unit reads as furniture, not floating planks.
    woodPanel(ctx, unit.x - 6, 74, 10, 288, pal.wood, pal.woodDark, unit.x);
    woodPanel(ctx, unit.x + unit.w - 4, 74, 10, 288, pal.wood, pal.woodDark, unit.x + 9);
    woodPanel(ctx, unit.x - 10, 64, unit.w + 20, 14, pal.wood, pal.woodDark, unit.x + 3);
    for (const boardY of SHELF_BOARDS) {
      woodPanel(ctx, unit.x - 4, boardY, unit.w + 8, 10, pal.wood, pal.woodDark, boardY);
    }
    woodPanel(ctx, unit.x - 4, 356, unit.w + 8, 10, pal.wood, pal.woodDark, 7);
  }
  layout.books.forEach((book, i) => {
    const d = diffOn(`book-${i}`);
    if (d && d.kind === 'vanish') {
      // A pale dust outline where the volume stood.
      ctx.strokeStyle = 'rgba(240,225,195,0.35)';
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(book.x, book.y, book.w, book.h);
      ctx.setLineDash([]);
      return;
    }
    const color = d && d.kind === 'recolor' ? d.color : book.color;
    const tilt = book.tilt + (d && d.kind === 'angle' ? d.delta : 0);
    ctx.save();
    ctx.translate(book.x + book.w / 2, book.y + book.h);
    ctx.rotate(tilt);
    ctx.fillStyle = verticalGradient(ctx, 0, -book.h, book.h, shade(color, 22), shade(color, -24));
    ctx.fillRect(-book.w / 2, -book.h, book.w, book.h);
    ctx.strokeStyle = shade(color, -52);
    ctx.lineWidth = 1;
    ctx.strokeRect(-book.w / 2, -book.h, book.w, book.h);
    if (book.band) {
      ctx.fillStyle = 'rgba(240,214,150,0.85)';
      ctx.fillRect(-book.w / 2 + 1.5, -book.h + 7, book.w - 3, 3);
      ctx.fillRect(-book.w / 2 + 1.5, -13, book.w - 3, 3);
    }
    ctx.fillStyle = 'rgba(255,244,214,0.75)';
    ctx.fillRect(-1.5, -book.h + 16, 3, Math.max(8, book.h - 36));
    ctx.restore();
  });
  layout.jars.forEach((jar, i) => {
    const d = diffOn(`jar-${i}`);
    if (d && d.kind === 'vanish') {
      ctx.strokeStyle = 'rgba(240,225,195,0.35)';
      ctx.setLineDash([4, 4]);
      roundedRect(ctx, jar.x, jar.y, jar.w, jar.h, 6);
      ctx.stroke();
      ctx.setLineDash([]);
      return;
    }
    const color = d && d.kind === 'recolor' ? d.color : jar.color;
    const level = Math.max(0.06, Math.min(0.94, jar.level + (d && d.kind === 'level' ? d.delta : 0)));
    roundedRect(ctx, jar.x, jar.y, jar.w, jar.h, 6);
    ctx.fillStyle = 'rgba(220,238,240,0.28)';
    ctx.fill();
    const fillH = jar.h * level;
    ctx.save();
    roundedRect(ctx, jar.x, jar.y, jar.w, jar.h, 6);
    ctx.clip();
    ctx.fillStyle = verticalGradient(ctx, jar.x, jar.y + jar.h - fillH, fillH, shade(color, 26), shade(color, -30));
    ctx.fillRect(jar.x, jar.y + jar.h - fillH, jar.w, fillH);
    // Contents: screw heads and gear blanks glinting through the glass.
    const rng = mulberry32(scene.seed + i * 31);
    ctx.fillStyle = 'rgba(255,240,200,0.8)';
    for (let k = 0; k < 7; k++) {
      ctx.beginPath();
      ctx.arc(jar.x + 4 + rng() * (jar.w - 8), jar.y + jar.h - rng() * fillH, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    roundedRect(ctx, jar.x, jar.y, jar.w, jar.h, 6);
    ctx.strokeStyle = 'rgba(230,245,245,0.65)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(jar.x + 3, jar.y + 5, 3, jar.h - 14);
    if (jar.cork) {
      ctx.fillStyle = '#c9a86a';
      roundedRect(ctx, jar.x + jar.w * 0.22, jar.y - 7, jar.w * 0.56, 9, 3);
      ctx.fill();
      ctx.strokeStyle = '#8a6a3a';
      ctx.stroke();
    }
  });
}

function paintCenterpiece(ctx, scene, pal, diffOn, timeMs) {
  const kind = scene.centerpiece;
  if (kind === 'grand-clock') paintGrandClock(ctx, pal, timeMs);
  else if (kind === 'gear-wall') paintGearWall(ctx, pal, timeMs);
  else if (kind === 'pendulums') paintPendulumFrame(ctx, pal, diffOn, timeMs);
  else if (kind === 'astrolabe') paintAstrolabe(ctx, pal, diffOn('centerpiece'));
  else if (kind === 'vault-door') paintVaultDoor(ctx, pal, diffOn('centerpiece'));
  else if (kind === 'orrery') paintOrrery(ctx, pal, diffOn);
}

function paintGrandClock(ctx, pal, timeMs) {
  const x = 400;
  glowDisc(ctx, x, 380, 150, 'rgba(0,0,0,0.6)', 0.3);
  woodPanel(ctx, x - 62, 252, 124, 244, pal.wood, pal.woodDark, 11);
  ctx.beginPath();
  ctx.arc(x, 252, 62, Math.PI, 0);
  ctx.fillStyle = shade(pal.wood, 6);
  ctx.fill();
  ctx.strokeStyle = pal.woodDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  for (const fx of [-52, 0, 52]) {
    ctx.beginPath();
    ctx.arc(x + fx, fx === 0 ? 182 : 206, 9, 0, Math.PI * 2);
    ctx.fillStyle = pal.accent;
    ctx.fill();
    ctx.strokeStyle = shade(pal.accent, -60);
    ctx.stroke();
  }
  drawClockFace(ctx, x, 292, 50, -0.7, 2.2, pal.paper, pal.accent, '#33241a');
  // Glass pendulum door with weights and chains.
  roundedRect(ctx, x - 42, 356, 84, 128, 8);
  ctx.fillStyle = 'rgba(24,20,32,0.82)';
  ctx.fill();
  ctx.strokeStyle = shade(pal.wood, 30);
  ctx.lineWidth = 3;
  ctx.stroke();
  const swing = Math.sin(timeMs / 640) * 0.13;
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, 362);
  ctx.lineTo(x + Math.sin(swing) * 92, 362 + Math.cos(swing) * 92);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + Math.sin(swing) * 92, 362 + Math.cos(swing) * 92, 17, 0, Math.PI * 2);
  ctx.fillStyle = verticalGradient(ctx, x, 436, 34, shade(pal.accent, 34), shade(pal.accent, -40));
  ctx.fill();
  ctx.strokeStyle = shade(pal.accent, -64);
  ctx.stroke();
  for (const wx of [-30, 30]) {
    ctx.strokeStyle = 'rgba(220,200,160,0.7)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(x + wx, 360);
    ctx.lineTo(x + wx, 428);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#8a6a3a';
    roundedRect(ctx, x + wx - 6, 428, 12, 34, 5);
    ctx.fill();
  }
}

function paintGearWall(ctx, pal, timeMs) {
  glowDisc(ctx, 400, 380, 155, 'rgba(0,0,0,0.6)', 0.3);
  ctx.beginPath();
  ctx.arc(400, 380, 122, 0, Math.PI * 2);
  ctx.fillStyle = shade(pal.wallDeep, -8);
  ctx.fill();
  ctx.strokeStyle = pal.woodDark;
  ctx.lineWidth = 8;
  ctx.stroke();
  rivetRing(ctx, 400, 380, 112, 16, pal.accent);
  drawGear(ctx, 400, 380, 104, 18, timeMs / 14000, '#b0824a', '#6e4f26');
  drawGear(ctx, 326, 312, 44, 12, -timeMs / 9000, pal.accent2, shade(pal.accent2, -52));
  drawGear(ctx, 478, 448, 38, 11, -timeMs / 8000, '#8a5a6e', '#5d3a4a');
  drawClockFace(ctx, 400, 380, 40, -1.1, 0.6, pal.paper, pal.wood, '#33241a');
}

function paintPendulumFrame(ctx, pal, diffOn, timeMs) {
  glowDisc(ctx, 400, 390, 155, 'rgba(0,0,0,0.6)', 0.3);
  woodPanel(ctx, 292, 262, 16, 234, pal.wood, pal.woodDark, 5);
  woodPanel(ctx, 492, 262, 16, 234, pal.wood, pal.woodDark, 6);
  woodPanel(ctx, 284, 246, 232, 20, pal.wood, pal.woodDark, 7);
  woodPanel(ctx, 284, 488, 232, 14, pal.wood, pal.woodDark, 8);
  ctx.beginPath();
  ctx.arc(400, 246, 30, Math.PI, 0);
  ctx.fillStyle = shade(pal.wood, 8);
  ctx.fill();
  ctx.strokeStyle = pal.woodDark;
  ctx.stroke();
  drawClockFace(ctx, 400, 300, 34, 0.8, -2.0, pal.paper, pal.accent, '#33241a');
  const pivots = [338, 400, 462];
  pivots.forEach((px, i) => {
    const d = diffOn(`pendulum-${i}`);
    const extra = d ? d.delta : 0;
    const angle = Math.sin(timeMs / (700 + i * 130) + i * 1.7) * 0.1 + (i - 1) * 0.16 + extra;
    const len = 168;
    const bobX = px + Math.sin(angle) * len;
    const bobY = 272 + Math.cos(angle) * len;
    ctx.strokeStyle = 'rgba(235,215,175,0.85)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(px, 272);
    ctx.lineTo(bobX, bobY);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(bobX, bobY, 21, 0, Math.PI * 2);
    ctx.fillStyle = verticalGradient(ctx, bobX, bobY - 21, 42, shade(pal.accent, 36), shade(pal.accent, -42));
    ctx.fill();
    ctx.strokeStyle = shade(pal.accent, -66);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(bobX - 6, bobY - 7, 5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fill();
  });
}

function paintAstrolabe(ctx, pal, ringDiff) {
  glowDisc(ctx, 400, 376, 155, 'rgba(0,0,0,0.6)', 0.3);
  // Stand.
  ctx.strokeStyle = pal.woodDark;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(400, 478);
  ctx.lineTo(356, 500);
  ctx.moveTo(400, 478);
  ctx.lineTo(444, 500);
  ctx.stroke();
  const tilt = ringDiff ? ringDiff.delta : 0;
  const ring = (r, color, width, dash) => {
    ctx.beginPath();
    ctx.arc(400, 376, r, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash ?? []);
    ctx.stroke();
    ctx.setLineDash([]);
  };
  ring(110, '#a87c46', 10);
  rivetRing(ctx, 400, 376, 110, 24, '#e8c15a');
  ring(88, '#8a6a3a', 4, [7, 6]);
  ctx.save();
  ctx.translate(400, 376);
  ctx.rotate(0.5 + tilt);
  ctx.beginPath();
  ctx.ellipse(0, 0, 72, 30, 0, 0, Math.PI * 2);
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, 30, 72, 0, 0, Math.PI * 2);
  ctx.strokeStyle = '#7d9ec7';
  ctx.stroke();
  // Sighting bar with counterweight.
  ctx.rotate(-0.5 - tilt);
  ctx.rotate(-0.72 + tilt);
  ctx.fillStyle = '#b0824a';
  roundedRect(ctx, -84, -5, 168, 10, 5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(84, 0, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#e8c15a';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-84, 0, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#8a6a3a';
  ctx.fill();
  ctx.restore();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    drawStar(ctx, 400 + Math.cos(a) * 99, 376 + Math.sin(a) * 99, 4.4, '#ffe9b0');
  }
  ctx.beginPath();
  ctx.arc(400, 376, 15, 0, Math.PI * 2);
  ctx.fillStyle = '#e8c15a';
  ctx.fill();
  ctx.strokeStyle = '#8a6a3a';
  ctx.lineWidth = 2.4;
  ctx.stroke();
}

function paintVaultDoor(ctx, pal, dialDiff) {
  glowDisc(ctx, 400, 382, 158, 'rgba(0,0,0,0.65)', 0.34);
  ctx.beginPath();
  ctx.arc(400, 382, 120, 0, Math.PI * 2);
  ctx.fillStyle = verticalGradient(ctx, 400, 262, 240, '#3d5a4c', '#24382f');
  ctx.fill();
  ctx.strokeStyle = '#16241d';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(400, 382, 104, 0, Math.PI * 2);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 3;
  ctx.stroke();
  rivetRing(ctx, 400, 382, 112, 20, pal.accent);
  // Hinges and a keyhole escutcheon.
  for (const hy of [318, 446]) {
    woodPanel(ctx, 502, hy, 30, 20, '#8a6a3a', '#5d4520', hy);
  }
  ctx.beginPath();
  ctx.arc(400, 382, 62, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(20,32,26,0.55)';
  ctx.fill();
  ctx.strokeStyle = shade(pal.accent, -20);
  ctx.lineWidth = 2.4;
  ctx.stroke();
  // Numbered dial; the difference turns it to another number.
  const turn = dialDiff ? dialDiff.delta : 0;
  ctx.save();
  ctx.translate(400, 382);
  ctx.rotate(turn);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.fillStyle = pal.paper;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i * 5), Math.cos(a) * 50, Math.sin(a) * 50);
  }
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(400, 312);
  ctx.lineTo(392, 296);
  ctx.lineTo(408, 296);
  ctx.closePath();
  ctx.fillStyle = '#c73e4e';
  ctx.fill();
  // Spoke handle.
  ctx.save();
  ctx.translate(400, 382);
  ctx.rotate(0.4 + turn * 0.5);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 34, Math.sin(a) * 34);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 38, Math.sin(a) * 38, 8, 0, Math.PI * 2);
    ctx.fillStyle = shade(pal.accent, 16);
    ctx.fill();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(400, 382, 13, 0, Math.PI * 2);
  ctx.fillStyle = shade(pal.accent, 24);
  ctx.fill();
  ctx.strokeStyle = shade(pal.accent, -60);
  ctx.stroke();
}

function paintOrrery(ctx, pal, diffOn) {
  glowDisc(ctx, 400, 380, 158, 'rgba(0,0,0,0.6)', 0.3);
  // Column and base.
  woodPanel(ctx, 388, 452, 24, 44, pal.wood, pal.woodDark, 4);
  ctx.beginPath();
  ctx.ellipse(400, 500, 74, 13, 0, 0, Math.PI * 2);
  ctx.fillStyle = shade(pal.wood, -8);
  ctx.fill();
  ctx.strokeStyle = pal.woodDark;
  ctx.stroke();
  // Orbit rings.
  for (const [rx, ry] of [[118, 44], [92, 34], [64, 24]]) {
    ctx.beginPath();
    ctx.ellipse(400, 380, rx, ry, -0.32, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(220,190,140,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(220,190,140,0.8)';
  ctx.lineWidth = 3;
  for (const [px, py] of [[318, 314], [484, 326], [452, 446]]) {
    ctx.beginPath();
    ctx.moveTo(400, 380);
    ctx.lineTo(px, py);
    ctx.stroke();
  }
  glowDisc(ctx, 400, 380, 66, 'rgba(255,200,110,0.9)', 0.55);
  ctx.beginPath();
  ctx.arc(400, 380, 27, 0, Math.PI * 2);
  ctx.fillStyle = verticalGradient(ctx, 400, 353, 54, '#ffe2a8', '#d98e4a');
  ctx.fill();
  ctx.strokeStyle = '#a8642e';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Ringed planet (planet-0).
  const ringDiff = diffOn('planet-0');
  ctx.save();
  ctx.translate(318, 314);
  ctx.rotate(-0.42 + (ringDiff ? ringDiff.delta : 0));
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 10, 0, 0, Math.PI * 2);
  ctx.strokeStyle = '#e8c9a0';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();
  planetBall(ctx, 318, 314, 19, '#c9a86a', '#8a6a3a');
  // Outer planet (planet-1), small moon planet (planet-2).
  const p1 = diffOn('planet-1');
  planetBall(ctx, 484, 326, 17, p1 ? p1.color : '#c76b4e', '#7d4034');
  planetBall(ctx, 452, 446, 13, '#7d9ec7', '#4a6285');
  planetBall(ctx, 322, 432, 10, '#93b57f', '#5d7a4a');
  planetBall(ctx, 492, 420, 8, '#b57f8e', '#7d4a5a');
}

function planetBall(ctx, x, y, r, color, dark) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = verticalGradient(ctx, x, y - r, r * 2, shade(color, 34), shade(color, -36));
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  for (const fy of [-0.42, -0.05, 0.34]) {
    ctx.beginPath();
    ctx.ellipse(x, y + fy * r, r, r * 0.32, 0, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x - r * 0.36, y - r * 0.4, r * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fill();
}

function paintGlobe(ctx, pal, globeDiff) {
  const ocean = globeDiff ? globeDiff.color : '#3a6e8e';
  ctx.strokeStyle = pal.woodDark;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(248, 452);
  ctx.lineTo(248, 472);
  ctx.moveTo(224, 474);
  ctx.lineTo(272, 474);
  ctx.stroke();
  ctx.save();
  ctx.translate(248, 424);
  ctx.rotate(0.41);
  ctx.beginPath();
  ctx.arc(0, 0, 31, 0, Math.PI * 2);
  ctx.fillStyle = verticalGradient(ctx, 0, -31, 62, shade(ocean, 34), shade(ocean, -34));
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = '#c9b078';
  const blobs = [[-14, -12, 13], [10, -4, 11], [-4, 14, 12], [16, 16, 8], [-20, 8, 8]];
  for (const [bx, by, br] of blobs) {
    ctx.beginPath();
    ctx.ellipse(bx, by, br, br * 0.68, bx * 0.04, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.translate(248, 424);
  ctx.rotate(0.41);
  ctx.beginPath();
  ctx.arc(0, 0, 31, 0, Math.PI * 2);
  ctx.strokeStyle = shade(ocean, -56);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, 36, 12, 0, 0, Math.PI * 2);
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

function paintHourglassStand(ctx, pal) {
  woodPanel(ctx, 524, 468, 56, 9, pal.wood, pal.woodDark, 9);
}

function paintHourglass(ctx, pal, hourglassDiff) {
  const run = 0.45 + (hourglassDiff && hourglassDiff.kind === 'level' ? hourglassDiff.delta : 0);
  const x = 552;
  ctx.fillStyle = pal.wood;
  roundedRect(ctx, x - 24, 392, 48, 9, 4);
  ctx.fill();
  roundedRect(ctx, x - 24, 458, 48, 9, 4);
  ctx.fill();
  ctx.strokeStyle = pal.woodDark;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x - 24, 392, 48, 9);
  ctx.strokeRect(x - 24, 458, 48, 9);
  for (const px of [-19, 19]) {
    ctx.fillStyle = shade(pal.wood, -18);
    ctx.fillRect(x + px - 3, 401, 6, 57);
  }
  ctx.beginPath();
  ctx.moveTo(x - 17, 401);
  ctx.bezierCurveTo(x - 17, 424, x - 3, 426, x - 2, 430);
  ctx.bezierCurveTo(x - 3, 434, x - 17, 436, x - 17, 458);
  ctx.lineTo(x + 17, 458);
  ctx.bezierCurveTo(x + 17, 436, x + 3, 434, x + 2, 430);
  ctx.bezierCurveTo(x + 3, 426, x + 17, 424, x + 17, 401);
  ctx.closePath();
  ctx.fillStyle = 'rgba(225,242,245,0.3)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(235,248,250,0.75)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  // Sand: a shrinking cone above, a growing pile below.
  const topH = 26 * (1 - run);
  ctx.beginPath();
  ctx.moveTo(x - 15, 403);
  ctx.lineTo(x + 15, 403);
  ctx.lineTo(x, 403 + topH + 8);
  ctx.closePath();
  ctx.fillStyle = '#e8c98a';
  ctx.fill();
  ctx.strokeStyle = '#e8c98a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, 430);
  ctx.lineTo(x, 452 - run * 10);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 16, 458);
  ctx.quadraticCurveTo(x, 458 - 8 - run * 16, x + 16, 458);
  ctx.closePath();
  ctx.fillStyle = '#e0bd78';
  ctx.fill();
}

function paintRug(ctx, pal, rugDiff) {
  const border = rugDiff && rugDiff.kind === 'recolor' ? rugDiff.color : '#8c3b2e';
  const stripes = 4 + (rugDiff && rugDiff.kind === 'count' ? rugDiff.delta : 0);
  ctx.beginPath();
  ctx.ellipse(400, 552, 238, 42, 0, 0, Math.PI * 2);
  ctx.fillStyle = shade(border, -18);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(400, 552, 224, 37, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.paper;
  ctx.globalAlpha = 0.16;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.ellipse(400, 552, 206, 32, 0, 0, Math.PI * 2);
  ctx.fillStyle = shade(border, 16);
  ctx.fill();
  // Border stripes along the left arc carry the count difference.
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 3.4;
  for (let i = 0; i < stripes; i++) {
    const a = Math.PI * (0.78 + i * 0.11);
    ctx.beginPath();
    ctx.moveTo(400 + Math.cos(a) * 196, 552 + Math.sin(a) * 30);
    ctx.lineTo(400 + Math.cos(a) * 228, 552 + Math.sin(a) * 39);
    ctx.stroke();
  }
  // Diamond medallions.
  for (const dx of [-150, -78, 78, 150]) {
    ctx.save();
    ctx.translate(400 + dx, 552);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = 'rgba(240,220,175,0.75)';
    ctx.fillRect(-8, -8, 16, 16);
    ctx.fillStyle = shade(border, -26);
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
  }
}

function paintBench(ctx, scene, pal, diffOn, timeMs) {
  // Bench top, apron with drawers, legs.
  woodPanel(ctx, 226, 490, 348, 16, pal.wood, pal.woodDark, 13);
  woodPanel(ctx, 238, 506, 324, 34, shade(pal.wood, -14), pal.woodDark, 14);
  for (const dx of [252, 356, 460]) {
    ctx.strokeStyle = pal.woodDark;
    ctx.lineWidth = 2;
    ctx.strokeRect(dx, 512, 88, 22);
    ctx.beginPath();
    ctx.arc(dx + 44, 523, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = pal.accent;
    ctx.fill();
  }
  woodPanel(ctx, 240, 540, 16, 44, pal.woodDark, shade(pal.woodDark, -24), 15);
  woodPanel(ctx, 544, 540, 16, 44, pal.woodDark, shade(pal.woodDark, -24), 16);
  paintCandle(ctx, pal, diffOn('table-candle'), timeMs);
  paintBenchPaper(ctx, pal, diffOn('table-paper'));
  if (!diffOn('table-magnifier')) paintMagnifier(ctx, pal);
  if (!diffOn('table-tool')) paintCalipers(ctx, pal, null);
  else if (diffOn('table-tool').kind === 'angle') paintCalipers(ctx, pal, diffOn('table-tool'));
  paintKeys(ctx, pal, diffOn('table-keys'));
  // Scattered screws and a small gear blank between the tools.
  const rng = mulberry32(scene.seed * 3 + 1);
  ctx.fillStyle = '#d9c9a0';
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.arc(300 + rng() * 220, 482 + rng() * 7, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  drawGear(ctx, 376, 484, 9, 8, 0.7, '#a87c46', '#6e4f26');
}

function paintCandle(ctx, pal, candleDiff, timeMs) {
  const x = 272;
  ctx.beginPath();
  ctx.ellipse(x, 490, 20, 5, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#8a6a3a';
  ctx.fill();
  ctx.fillStyle = verticalGradient(ctx, x, 452, 38, '#f5ecd4', '#d9c9a0');
  roundedRect(ctx, x - 9, 452, 18, 38, 4);
  ctx.fill();
  ctx.strokeStyle = '#b8a278';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = 'rgba(245,236,212,0.9)';
  ctx.beginPath();
  ctx.ellipse(x - 9, 462, 3.4, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  if (!candleDiff) {
    const sway = Math.sin(timeMs / 210) * 2.2;
    glowDisc(ctx, x, 440, 46, 'rgba(255,190,100,0.9)', 0.5);
    ctx.beginPath();
    ctx.moveTo(x, 426);
    ctx.bezierCurveTo(x + 7 + sway, 438, x + 5, 448, x, 452);
    ctx.bezierCurveTo(x - 5, 448, x - 7 + sway, 438, x, 426);
    ctx.fillStyle = '#ffb84d';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, 444, 3.2, 5.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#fff0c0';
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(200,200,210,0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 450);
    ctx.bezierCurveTo(x + 6, 440, x - 6, 434, x + 3, 424);
    ctx.stroke();
  }
  ctx.fillStyle = '#33241a';
  ctx.fillRect(x - 1, 448, 2, 5);
}

function paintBenchPaper(ctx, pal, paperDiff) {
  ctx.save();
  ctx.translate(340, 472);
  ctx.rotate(-0.07);
  ctx.fillStyle = pal.paper;
  ctx.fillRect(-30, -20, 60, 40);
  ctx.strokeStyle = 'rgba(120,92,56,0.7)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-30, -20, 60, 40);
  if (paperDiff && paperDiff.kind === 'symbol') {
    ctx.beginPath();
    ctx.arc(-4, 0, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#e8c15a';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(3, -4, 10, 0, Math.PI * 2);
    ctx.fillStyle = pal.paper;
    ctx.fill();
    drawStar(ctx, 16, -10, 5, '#8a6a3a');
  } else {
    drawGear(ctx, -6, 0, 14, 9, 0.3, 'rgba(138,106,58,0.85)', '#6e4f26');
    ctx.strokeStyle = 'rgba(90,64,40,0.8)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(-6, 0, 19, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(90,64,40,0.55)';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(12, -8 + i * 8);
    ctx.lineTo(26, -8 + i * 8);
    ctx.stroke();
  }
  ctx.restore();
}

function paintMagnifier(ctx, pal) {
  ctx.save();
  ctx.translate(408, 466);
  ctx.rotate(-0.6);
  ctx.beginPath();
  ctx.arc(0, -6, 17, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(205,232,245,0.4)';
  ctx.fill();
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 4.4;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -6, 12, Math.PI * 1.05, Math.PI * 1.45);
  ctx.stroke();
  ctx.strokeStyle = pal.woodDark;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 11);
  ctx.lineTo(0, 30);
  ctx.stroke();
  ctx.restore();
}

function paintCalipers(ctx, pal, toolDiff) {
  ctx.save();
  ctx.translate(472, 464);
  ctx.rotate(-0.5 + (toolDiff ? toolDiff.delta : 0));
  ctx.strokeStyle = '#c9ccd4';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.quadraticCurveTo(-16, 2, -13, 24);
  ctx.moveTo(0, -16);
  ctx.quadraticCurveTo(16, 2, 13, 24);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -16, 6.5, 0, Math.PI * 2);
  ctx.fillStyle = pal.accent;
  ctx.fill();
  ctx.strokeStyle = shade(pal.accent, -56);
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-13, 26, 3, 0, Math.PI * 2);
  ctx.arc(13, 26, 3, 0, Math.PI * 2);
  ctx.fillStyle = '#8a8f9a';
  ctx.fill();
  ctx.restore();
}

function paintKeys(ctx, pal, keysDiff) {
  const shift = keysDiff && keysDiff.kind === 'shift' ? keysDiff : { dx: 0, dy: 0 };
  const count = 2 + (keysDiff && keysDiff.kind === 'count' ? keysDiff.delta : 0);
  const x = 532 + shift.dx;
  const y = 466 + shift.dy;
  ctx.strokeStyle = '#b8a278';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y - 8, 11, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < count; i++) {
    const a = -0.7 + i * 0.62;
    ctx.save();
    ctx.translate(x + Math.sin(a) * 10, y + 2);
    ctx.rotate(a);
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 22);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -4, 5.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(0, 16);
    ctx.lineTo(7, 16);
    ctx.moveTo(0, 22);
    ctx.lineTo(6, 22);
    ctx.stroke();
    ctx.restore();
  }
}

function paintPlant(ctx, pal, plantDiff) {
  const fronds = 7 + (plantDiff && plantDiff.kind === 'count' ? plantDiff.delta : 0);
  const x = 86;
  for (let i = 0; i < fronds; i++) {
    const a = -Math.PI / 2 + (i - (fronds - 1) / 2) * 0.34;
    const len = 58 + ((i * 29) % 26);
    const tipX = x + Math.cos(a) * len;
    const tipY = 492 + Math.sin(a) * len;
    ctx.strokeStyle = '#3f6e3a';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x, 494);
    ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.5, 492 + Math.sin(a) * len * 0.72, tipX, tipY);
    ctx.stroke();
    for (let k = 1; k <= 4; k++) {
      const t = k / 5;
      const lx = x + Math.cos(a) * len * t;
      const ly = 494 + Math.sin(a) * len * t * 0.94;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(a + (k % 2 ? 0.8 : -0.8));
      ctx.beginPath();
      ctx.ellipse(9, 0, 10, 3.6, 0, 0, Math.PI * 2);
      ctx.fillStyle = k % 2 ? '#4f8a46' : '#5da354';
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.beginPath();
  ctx.moveTo(x - 27, 492);
  ctx.lineTo(x + 27, 492);
  ctx.lineTo(x + 20, 540);
  ctx.lineTo(x - 20, 540);
  ctx.closePath();
  ctx.fillStyle = verticalGradient(ctx, x, 492, 48, '#b56b4a', '#7d4630');
  ctx.fill();
  ctx.strokeStyle = '#5d3220';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#c97e52';
  roundedRect(ctx, x - 30, 484, 60, 13, 4);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240,220,175,0.7)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x - 23, 514);
  ctx.lineTo(x + 23, 514);
  ctx.stroke();
}

function paintCrate(ctx, x, y, w, h, pal, stencil) {
  woodPanel(ctx, x, y, w, h, shade(pal.wood, 58), pal.woodDark, x);
  ctx.strokeStyle = pal.woodDark;
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
  ctx.beginPath();
  ctx.moveTo(x + 3, y + 3);
  ctx.lineTo(x + w - 3, y + h - 3);
  ctx.moveTo(x + w - 3, y + 3);
  ctx.lineTo(x + 3, y + h - 3);
  ctx.globalAlpha = 0.45;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(46,32,20,0.88)';
  roundedRect(ctx, x + 6, y + h / 2 - 11, w - 12, 22, 3);
  ctx.fill();
  ctx.fillStyle = pal.paper;
  ctx.font = `bold ${w > 60 ? 12 : 10}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(stencil, x + w / 2, y + h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
}

function paintCat(ctx, pal, catDiff, timeMs) {
  const x = 400;
  const y = 552;
  const tailSide = catDiff ? catDiff.delta : 1;
  const breathe = Math.sin(timeMs / 900) * 1.4;
  // Tail curling round the body; the difference flips its side.
  ctx.strokeStyle = '#4a3a52';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + tailSide * 34, y + 12);
  ctx.bezierCurveTo(
    x + tailSide * 58, y + 16,
    x + tailSide * 62, y - 12,
    x + tailSide * 44, y - 20,
  );
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240,220,190,0.75)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + tailSide * 52, y + 6);
  ctx.lineTo(x + tailSide * 58, y - 6);
  ctx.stroke();
  // Curled body.
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 42, 24 + breathe * 0.4, 0, 0, Math.PI * 2);
  ctx.fillStyle = verticalGradient(ctx, x, y - 20, 48, '#5d4a68', '#3d2f47');
  ctx.fill();
  ctx.strokeStyle = '#2c2136';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240,220,190,0.4)';
  ctx.lineWidth = 3.4;
  for (const dx of [-22, -8, 8, 22]) {
    ctx.beginPath();
    ctx.arc(x + dx, y + 2, 15, Math.PI * 1.15, Math.PI * 1.65);
    ctx.stroke();
  }
  // Head resting on paws, eyes shut.
  ctx.beginPath();
  ctx.arc(x - 30, y - 8 + breathe * 0.3, 19, 0, Math.PI * 2);
  ctx.fillStyle = '#55425f';
  ctx.fill();
  ctx.strokeStyle = '#2c2136';
  ctx.stroke();
  for (const ear of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x - 30 + ear * 13, y - 20);
    ctx.lineTo(x - 30 + ear * 17, y - 34);
    ctx.lineTo(x - 30 + ear * 3, y - 26);
    ctx.closePath();
    ctx.fillStyle = '#55425f';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 30 + ear * 11, y - 22);
    ctx.lineTo(x - 30 + ear * 14, y - 30);
    ctx.lineTo(x - 30 + ear * 6, y - 25);
    ctx.closePath();
    ctx.fillStyle = '#c98a9e';
    ctx.fill();
  }
  ctx.strokeStyle = '#241a2e';
  ctx.lineWidth = 2.2;
  for (const eye of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x - 30 + eye * 8, y - 10, 4.4, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  ctx.fillStyle = '#c98a9e';
  ctx.beginPath();
  ctx.moveTo(x - 33, y - 3);
  ctx.lineTo(x - 27, y - 3);
  ctx.lineTo(x - 30, y + 1);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(245,235,220,0.7)';
  ctx.lineWidth = 1.3;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x - 30 + side * 10, y - 2 + i * 3);
      ctx.lineTo(x - 30 + side * 26, y - 5 + i * 4);
      ctx.stroke();
    }
  }
  ctx.beginPath();
  ctx.ellipse(x - 12, y + 22, 15, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 16, y + 22, 15, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#4a3a55';
  ctx.fill();
}

function paintVignette(ctx) {
  const grad = ctx.createRadialGradient(400, 300, 300, 400, 300, 560);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(8,5,14,0.42)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
}
