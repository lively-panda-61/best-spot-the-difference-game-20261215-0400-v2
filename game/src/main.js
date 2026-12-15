// The Clockmaker's Vault — screens, input, markers and the hunt loop.
// Pure rules live in hunt-state.js; painting lives in room-painter.js.
import { SCENES } from './scene-catalog.js';
import { layoutFor } from './room-layout.js';
import { drawScene } from './room-painter.js';
import { drawGear } from './paint-helpers.js';
import {
  DIFFICULTIES, createHunt, attemptSpot, useHint, tickHunt,
  remainingCount, starsFor,
} from './hunt-state.js';
import { VaultAudio } from './vault-audio.js';

const $ = (id) => document.getElementById(id);
const audio = new VaultAudio();

const progress = loadProgress();
let difficultyKey = progress.difficulty ?? 'steady';
audio.muted = Boolean(progress.muted);

let hunt = null;
let huntSceneIndex = 0;
let particles = [];
let missMarks = [];
let hintMark = null;
let reticle = { panel: 'left', x: 400, y: 300, visible: false };
let lastTickSecond = -1;
let overlayShownFor = null;

function loadProgress() {
  try {
    return JSON.parse(localStorage.getItem('clockmakers-vault') ?? '{}');
  } catch {
    return {};
  }
}

function saveProgress() {
  progress.difficulty = difficultyKey;
  progress.muted = audio.muted;
  try {
    localStorage.setItem('clockmakers-vault', JSON.stringify(progress));
  } catch { /* private mode: progress simply does not persist */ }
}

function sceneRecord(index) {
  progress.scenes ??= {};
  return progress.scenes[SCENES[index].id] ?? { stars: 0, best: 0 };
}

function isUnlocked(index) {
  if (index === 0) return true;
  return sceneRecord(index - 1).stars > 0 || sceneRecord(index).stars > 0;
}

// ---------- chrome: brand gear, tabs, difficulty ----------

function paintBrandGear(timeMs) {
  const ctx = $('brand-gear').getContext('2d');
  ctx.clearRect(0, 0, 52, 52);
  drawGear(ctx, 26, 26, 23, 10, timeMs / 5200, '#c9a86a', '#7d5c2e');
  drawGear(ctx, 26, 26, 10, 7, -timeMs / 3400, '#4fae9d', '#2e6e62');
}

function buildTabs() {
  const nav = $('scene-tabs');
  nav.innerHTML = '';
  SCENES.forEach((scene, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = `${i + 1}. ${scene.title.replace('The ', '')}`;
    btn.disabled = !isUnlocked(i);
    btn.classList.toggle('active', hunt !== null && i === huntSceneIndex && !$('hunt').hidden);
    btn.addEventListener('click', () => { audio.click(); startHunt(i); });
    nav.appendChild(btn);
  });
}

function buildDifficulty() {
  const wrap = $('difficulty-buttons');
  wrap.innerHTML = '';
  for (const [key, diff] of Object.entries(DIFFICULTIES)) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = diff.label;
    btn.title = diff.blurb;
    btn.classList.toggle('active', key === difficultyKey);
    btn.addEventListener('click', () => {
      difficultyKey = key;
      saveProgress();
      buildDifficulty();
      audio.click();
    });
    wrap.appendChild(btn);
  }
}

// ---------- menu ----------

function showMenu() {
  hunt = null;
  $('hunt').hidden = true;
  $('overlay').hidden = true;
  $('menu').hidden = false;
  $('hud').style.visibility = 'hidden';
  buildTabs();
  buildDifficulty();
  const cards = $('scene-cards');
  cards.innerHTML = '';
  SCENES.forEach((scene, i) => {
    const record = sceneRecord(i);
    const unlocked = isUnlocked(i);
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'scene-card';
    card.disabled = !unlocked;
    const thumb = document.createElement('canvas');
    thumb.width = 400;
    thumb.height = 300;
    const tctx = thumb.getContext('2d');
    tctx.scale(0.5, 0.5);
    drawScene(tctx, scene, layoutFor(scene), 'left', 1200);
    const title = document.createElement('h3');
    title.textContent = `${i + 1}. ${scene.title}`;
    const sub = document.createElement('p');
    sub.textContent = unlocked ? scene.subtitle : 'Finish the previous workshop to unlock';
    const meta = document.createElement('div');
    meta.className = 'card-meta';
    const stars = document.createElement('span');
    stars.className = 'card-stars';
    stars.textContent = '★'.repeat(record.stars) + '☆'.repeat(3 - record.stars);
    const info = document.createElement('span');
    info.className = 'card-best';
    info.textContent = record.best
      ? `${scene.diffs.length} differences · best ${record.best}`
      : `${scene.diffs.length} differences`;
    meta.append(stars, info);
    card.append(thumb, title, sub, meta);
    card.addEventListener('click', () => { audio.ensure(); audio.click(); startHunt(i); });
    cards.appendChild(card);
  });
  updateHudIdle();
}

function updateHudIdle() {
  $('hud-left').textContent = '–';
  $('hud-dots').textContent = '';
  $('hud-time').textContent = '–:––';
  $('time-fill').style.width = '100%';
  $('hud-score').textContent = '0';
  $('hud-combo').textContent = '';
  $('hud-time-box').classList.remove('urgent');
}

// ---------- hunt ----------

function startHunt(index, staged = null) {
  huntSceneIndex = index;
  const scene = SCENES[index];
  hunt = createHunt(scene, difficultyKey);
  particles = [];
  missMarks = [];
  hintMark = null;
  overlayShownFor = null;
  reticle = { panel: 'left', x: 400, y: 300, visible: false };
  if (staged) applyStaged(staged);
  $('menu').hidden = true;
  $('overlay').hidden = true;
  $('hunt').hidden = false;
  $('hud').style.visibility = 'visible';
  $('scene-caption').innerHTML =
    `${scene.title} <small>· ${scene.subtitle} · ${scene.diffs.length} differences</small>`;
  const leftNow = remainingCount(hunt);
  setMessage(staged?.message ?? (hunt.found.size > 0
    ? `${hunt.found.size} found — ${leftNow} differences still hiding.`
    : `${scene.diffs.length} differences are hiding. Ring them all.`));
  buildTabs();
  updateHud();
}

function applyStaged(staged) {
  const foundCount = Math.min(staged.found ?? 0, hunt.diffs.length);
  for (let i = 0; i < foundCount; i++) {
    hunt.found.add(hunt.diffs[i].id);
  }
  hunt.score = staged.score ?? foundCount * 125;
  hunt.combo = staged.combo ?? Math.min(foundCount, 3);
  if (staged.time != null) hunt.timeLeft = staged.time;
  if (staged.hints != null) hunt.hintsLeft = staged.hints;
  if (staged.hint) {
    const target = hunt.diffs.find((d) => !hunt.found.has(d.id));
    if (target) {
      hintMark = { diff: target, until: performance.now() + 60_000 };
      hunt.hinted.add(target.id);
    }
  }
  if (staged.complete) {
    for (const d of hunt.diffs) hunt.found.add(d.id);
    hunt.status = 'won';
    hunt.bestCombo = 6;
    hunt.combo = 6;
    hunt.score = staged.score ?? 1480;
    if (staged.time != null) hunt.timeLeft = staged.time;
  }
}

function setMessage(text) {
  $('hunt-message').textContent = text;
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function updateHud() {
  if (!hunt) return;
  const left = remainingCount(hunt);
  $('hud-left').textContent = String(left);
  $('hud-dots').textContent =
    '●'.repeat(hunt.found.size) + '○'.repeat(left);
  $('hud-time').textContent = formatTime(hunt.timeLeft);
  $('time-fill').style.width = `${Math.max(0, (hunt.timeLeft / hunt.totalTime) * 100)}%`;
  $('hud-score').textContent = String(hunt.score);
  $('hud-combo').textContent = hunt.combo >= 2 ? `${hunt.combo} in a row!` : '';
  $('hint-count').textContent = `(${hunt.hintsLeft})`;
  $('btn-hint').disabled = hunt.hintsLeft <= 0 || hunt.status !== 'playing';
  const urgent = hunt.status === 'playing' && hunt.timeLeft <= 30;
  const warning = hunt.status === 'playing' && hunt.timeLeft <= 60 && !urgent;
  $('hud-time-box').classList.toggle('urgent', urgent);
  $('panels').classList.toggle('urgent', urgent);
  $('panels').classList.toggle('warning', warning);
}

function burst(x, y) {
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 150;
    particles.push({
      x, y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed - 60,
      life: 0.75 + Math.random() * 0.4,
      age: 0,
      size: 2 + Math.random() * 3.4,
      color: ['#ffd98a', '#e8b34b', '#fff3cf', '#4fae9d'][i % 4],
    });
  }
}

function spot(panel, x, y) {
  if (!hunt || hunt.status !== 'playing') return;
  audio.ensure();
  const outcome = attemptSpot(hunt, x, y);
  if (outcome.result === 'found') {
    audio.find(hunt.combo);
    burst(outcome.diff.x, outcome.diff.y);
    if (hintMark && hintMark.diff.id === outcome.diff.id) hintMark = null;
    const left = remainingCount(hunt);
    setMessage(left > 0
      ? `${outcome.diff.label}. ${left} still hiding.`
      : `${outcome.diff.label}. That was the last one!`);
    if (hunt.status === 'won') finishHunt(true);
  } else if (outcome.result === 'miss') {
    audio.miss();
    missMarks.push({ panel, x, y, until: performance.now() + 650 });
    const wrap = panel === 'left' ? $('wrap-left') : $('wrap-right');
    wrap.classList.remove('shake');
    void wrap.offsetWidth;
    wrap.classList.add('shake');
    setMessage('Nothing there — five seconds gone.');
    if (hunt.status === 'lost') finishHunt(false);
  } else if (outcome.result === 'already') {
    setMessage('Already ringed. Keep hunting.');
  }
  updateHud();
}

function requestHint() {
  if (!hunt || hunt.status !== 'playing') return;
  audio.ensure();
  const target = useHint(hunt);
  if (!target) {
    setMessage('No hints left — trust your eyes.');
    return;
  }
  audio.hint();
  hintMark = { diff: target, until: performance.now() + 4200 };
  setMessage('A hint rings one hiding difference in cyan.');
  updateHud();
}

function togglePause() {
  if (!hunt || hunt.status !== 'playing') return;
  hunt.paused = !hunt.paused;
  $('btn-pause').innerHTML = hunt.paused ? 'Resume <kbd>P</kbd>' : 'Pause <kbd>P</kbd>';
  setMessage(hunt.paused ? 'Paused. The clock holds its breath.' : 'Hunting again.');
}

function finishHunt(won) {
  if (overlayShownFor === hunt) return;
  overlayShownFor = hunt;
  const scene = SCENES[huntSceneIndex];
  if (won) {
    audio.win();
    const stars = starsFor(hunt);
    progress.scenes ??= {};
    const record = sceneRecord(huntSceneIndex);
    progress.scenes[scene.id] = {
      stars: Math.max(record.stars, stars),
      best: Math.max(record.best, hunt.score),
    };
    saveProgress();
    $('overlay-title').textContent = `${scene.title} — solved!`;
    $('overlay-stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    $('overlay-text').textContent =
      `All ${hunt.diffs.length} differences ringed with ${formatTime(hunt.timeLeft)} to spare. ` +
      `Score ${hunt.score}, best chain ${hunt.bestCombo}, ${hunt.misses} miss${hunt.misses === 1 ? '' : 'es'}.`;
  } else {
    audio.lose();
    $('overlay-title').textContent = 'The clock ran out';
    $('overlay-stars').textContent = '';
    $('overlay-text').textContent =
      `${remainingCount(hunt)} difference${remainingCount(hunt) === 1 ? '' : 's'} stayed hidden in ${scene.title}. ` +
      'The missed ones are named below — study them, then hunt again.';
  }
  const list = $('overlay-list');
  list.innerHTML = '';
  for (const d of hunt.diffs) {
    const li = document.createElement('li');
    const found = hunt.found.has(d.id);
    li.textContent = `${found ? '✓' : '✗'} ${d.label}`;
    if (!found) li.className = 'missed';
    list.appendChild(li);
  }
  $('btn-next').style.display = huntSceneIndex < SCENES.length - 1 ? '' : 'none';
  buildTabs();
  updateHud();
  setTimeout(() => { $('overlay').hidden = false; }, won ? 650 : 350);
}

// ---------- painting the hunt ----------

function drawMarkers(ctx, panel, timeMs) {
  if (!hunt) return;
  for (const d of hunt.diffs) {
    if (!hunt.found.has(d.id)) continue;
    const pulse = 1 + Math.sin(timeMs / 300) * 0.03;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(40,26,10,0.85)';
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,217,138,0.98)';
    ctx.lineWidth = 5.5;
    ctx.shadowColor = 'rgba(232,179,75,0.9)';
    ctx.shadowBlur = 12;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r * pulse - 5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,243,207,0.55)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    // Check badge at the ring's shoulder.
    const bx = d.x + d.r * 0.72;
    const by = d.y - d.r * 0.72;
    ctx.beginPath();
    ctx.arc(bx, by, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#3fae8a';
    ctx.fill();
    ctx.strokeStyle = '#eafff4';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx - 5.5, by + 0.5);
    ctx.lineTo(bx - 1.5, by + 4.5);
    ctx.lineTo(bx + 6, by - 4.5);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  if (hintMark && performance.now() < hintMark.until) {
    const d = hintMark.diff;
    const pulse = 1 + Math.sin(timeMs / 180) * 0.09;
    ctx.beginPath();
    ctx.arc(d.x, d.y, (d.r + 14) * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(95,220,240,0.95)';
    ctx.lineWidth = 3.6;
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -timeMs / 40;
    ctx.shadowColor = 'rgba(95,220,240,0.9)';
    ctx.shadowBlur = 14;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;
  }
  for (const mark of missMarks) {
    if (mark.panel !== panel) continue;
    ctx.strokeStyle = 'rgba(224,90,107,0.95)';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mark.x - 13, mark.y - 13);
    ctx.lineTo(mark.x + 13, mark.y + 13);
    ctx.moveTo(mark.x + 13, mark.y - 13);
    ctx.lineTo(mark.x - 13, mark.y + 13);
    ctx.stroke();
  }
  if (reticle.visible && reticle.panel === panel && hunt.status === 'playing') {
    ctx.strokeStyle = 'rgba(95,220,240,0.95)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(reticle.x, reticle.y, 21, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    for (const [dx, dy] of [[0, -30], [0, 30], [-30, 0], [30, 0]]) {
      ctx.moveTo(reticle.x + dx * 0.72, reticle.y + dy * 0.72);
      ctx.lineTo(reticle.x + dx, reticle.y + dy);
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(reticle.x, reticle.y, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(95,220,240,0.95)';
    ctx.fill();
  }
  // Find particles fly on both twins at once.
  for (const p of particles) {
    const alpha = Math.max(0, 1 - p.age / p.life);
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (hunt.paused) {
    ctx.fillStyle = 'rgba(12,9,20,0.55)';
    ctx.fillRect(0, 0, 800, 600);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Paused', 400, 306);
  }
}

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  paintBrandGear(now);
  if (hunt && !$('hunt').hidden) {
    if (hunt.status === 'playing' && !hunt.paused) {
      tickHunt(hunt, dt);
      const second = Math.ceil(hunt.timeLeft);
      if (hunt.timeLeft <= 10.5 && second !== lastTickSecond && hunt.timeLeft > 0) {
        lastTickSecond = second;
        audio.tick();
      }
      if (hunt.status === 'lost') finishHunt(false);
      updateHud();
    }
    particles = particles.filter((p) => (p.age += dt) < p.life);
    for (const p of particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
    }
    missMarks = missMarks.filter((m) => now < m.until);
    const scene = SCENES[huntSceneIndex];
    const layout = layoutFor(scene);
    const left = $('panel-left').getContext('2d');
    const right = $('panel-right').getContext('2d');
    drawScene(left, scene, layout, 'left', now);
    drawScene(right, scene, layout, 'right', now);
    drawMarkers(left, 'left', now);
    drawMarkers(right, 'right', now);
  }
  requestAnimationFrame(frame);
}

// ---------- input ----------

function panelPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * 800,
    y: ((event.clientY - rect.top) / rect.height) * 600,
  };
}

for (const [id, panel] of [['panel-left', 'left'], ['panel-right', 'right']]) {
  const canvas = $(id);
  canvas.addEventListener('pointerdown', (event) => {
    const { x, y } = panelPoint(canvas, event);
    reticle = { panel, x, y, visible: false };
    spot(panel, x, y);
  });
  canvas.addEventListener('focus', () => {
    reticle.panel = panel;
    reticle.visible = true;
  });
}

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') { toggleSound(); return; }
  if (!hunt || $('hunt').hidden) return;
  if (key.startsWith('arrow')) {
    event.preventDefault();
    const step = event.shiftKey ? 42 : 16;
    if (key === 'arrowleft') reticle.x -= step;
    if (key === 'arrowright') reticle.x += step;
    if (key === 'arrowup') reticle.y -= step;
    if (key === 'arrowdown') reticle.y += step;
    reticle.x = Math.max(12, Math.min(788, reticle.x));
    reticle.y = Math.max(12, Math.min(588, reticle.y));
    reticle.visible = true;
  } else if (key === 'enter' || key === ' ') {
    if (document.activeElement?.tagName === 'BUTTON') return;
    event.preventDefault();
    spot(reticle.panel, reticle.x, reticle.y);
  } else if (key === 'tab') {
    reticle.panel = reticle.panel === 'left' ? 'right' : 'left';
    reticle.visible = true;
  } else if (key === 'h') requestHint();
  else if (key === 'p') togglePause();
  else if (key === 'r') startHunt(huntSceneIndex);
});

function toggleSound() {
  audio.muted = !audio.muted;
  $('btn-sound').innerHTML = audio.muted ? 'Sound off <kbd>M</kbd>' : 'Sound on <kbd>M</kbd>';
  saveProgress();
  if (!audio.muted) audio.click();
}

$('btn-hint').addEventListener('click', requestHint);
$('btn-pause').addEventListener('click', togglePause);
$('btn-restart').addEventListener('click', () => startHunt(huntSceneIndex));
$('btn-menu').addEventListener('click', showMenu);
$('btn-sound').addEventListener('click', toggleSound);
$('btn-replay').addEventListener('click', () => startHunt(huntSceneIndex));
$('btn-overlay-menu').addEventListener('click', showMenu);
$('btn-next').addEventListener('click', () => {
  if (huntSceneIndex < SCENES.length - 1) startHunt(huntSceneIndex + 1);
});
if (audio.muted) $('btn-sound').innerHTML = 'Sound off <kbd>M</kbd>';

// ---------- boot, with staged links for screenshots ----------
// e.g. index.html#scene=4&found=4&time=96&hint=1  ·  #menu=1&unlock=4  ·  #scene=6&complete=1
function boot() {
  const params = new URLSearchParams(location.hash.slice(1));
  if (params.has('unlock')) {
    const unlock = Number(params.get('unlock'));
    progress.scenes ??= {};
    SCENES.forEach((scene, i) => {
      if (i < unlock && !progress.scenes[scene.id]) {
        progress.scenes[scene.id] = { stars: 3 - (i % 2), best: 900 + i * 140 };
      }
    });
  }
  if (params.has('scene')) {
    const index = Math.max(0, Math.min(SCENES.length - 1, Number(params.get('scene')) - 1));
    startHunt(index, {
      found: Number(params.get('found') ?? 0),
      time: params.has('time') ? Number(params.get('time')) : null,
      score: params.has('score') ? Number(params.get('score')) : null,
      combo: params.has('combo') ? Number(params.get('combo')) : null,
      hints: params.has('hints') ? Number(params.get('hints')) : null,
      hint: params.has('hint'),
      complete: params.has('complete'),
      message: params.get('message'),
    });
    if (params.has('complete')) finishHunt(true);
  } else {
    showMenu();
  }
  requestAnimationFrame(frame);
}

boot();
