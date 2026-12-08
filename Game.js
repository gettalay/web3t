import { Player } from './Player.js';
import { intersects } from './collision.js';
import { LEVELS, VIEW } from './levels.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const padScore = (value) => String(value).padStart(4, '0');

export class Game {
  constructor(canvas, input, ui) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.input = input;
    this.ui = ui;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.resizeCanvas();
    window.addEventListener('resize', () => this.resizeCanvas());

    this.levelIndex = 0;
    this.state = 'title';
    this.score = 0;
    this.best = this.readBest();
    this.progress = this.readProgress();
    this.unlocked = this.progress.unlocked;
    this.checkpointLevel = this.progress.checkpointLevel;
    this.checkpointScore = this.progress.checkpointScore;
    this.cameraX = 0;
    this.elapsed = 0;
    this.lastFrame = 0;
    this.toastTimer = 0;
    this.particles = [];
    this.updateBestLabel();
    this.loadLevel(0);
    this.updateHUD();
    this.showTitle();
    this.frame = this.frame.bind(this);
    requestAnimationFrame(this.frame);
  }

  resizeCanvas() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(VIEW.width * this.dpr);
    this.canvas.height = Math.round(VIEW.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  readBest() {
    try { return Math.max(0, Number(localStorage.getItem('parcelrun-best')) || 0); }
    catch { return 0; }
  }

  readProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem('parcelrun-progress') || 'null');
      if (saved && Number.isInteger(saved.unlocked)) {
        return {
          unlocked: clamp(saved.unlocked, 1, LEVELS.length),
          checkpointLevel: clamp(Number(saved.checkpointLevel) || 0, 0, LEVELS.length - 1),
          checkpointScore: Math.max(0, Number(saved.checkpointScore) || 0)
        };
      }
      return { unlocked: clamp(Number(localStorage.getItem('parcelrun-unlocked')) || 1, 1, LEVELS.length), checkpointLevel: 0, checkpointScore: 0 };
    } catch { return { unlocked: 1, checkpointLevel: 0, checkpointScore: 0 }; }
  }

  saveProgress() {
    try {
      localStorage.setItem('parcelrun-best', String(this.best));
      localStorage.setItem('parcelrun-unlocked', String(this.unlocked));
      localStorage.setItem('parcelrun-progress', JSON.stringify({ unlocked: this.unlocked, checkpointLevel: this.checkpointLevel, checkpointScore: this.checkpointScore }));
    } catch { /* Игра остаётся доступной даже в режиме приватного хранения. */ }
  }

  updateBestLabel() {
    this.ui.best.textContent = padScore(this.best);
  }

  loadLevel(index) {
    this.levelIndex = index;
    this.template = LEVELS[index];
    this.platforms = this.template.platforms.map((platform) => ({
      ...platform,
      originX: platform.x,
      originY: platform.y,
      motion: platform.motion ? { ...platform.motion } : null
    }));
    this.parcels = this.template.parcels.map((parcel, id) => ({ ...parcel, id, w: 23, h: 21, collected: false }));
    this.player = new Player(this.template.spawn);
    this.cameraX = 0;
    this.elapsed = 0;
    this.particles = [];
    this.updateHUD();
    this.updateDistricts();
  }

  startRun() {
    this.score = 0;
    this.checkpointLevel = 0;
    this.checkpointScore = 0;
    this.loadLevel(0);
    this.saveProgress();
    this.setState('playing');
    this.hideOverlay();
    this.input.setActive(true);
    this.lastFrame = 0;
    this.updateHUD();
  }

  togglePause() {
    if (this.state === 'playing') this.pause('ПАУЗА НА КРЫШЕ', 'Передохни. Район никуда не денется.', 'Продолжить забег');
    else if (this.state === 'paused') this.resume();
  }

  pause(title = 'ВКЛАДКА СКРЫТА', copy = 'Забег остановлен. Продолжишь — время кадра начнётся заново.', button = 'Продолжить забег') {
    if (this.state !== 'playing') return;
    this.setState('paused');
    this.input.setActive(false);
    this.lastFrame = 0;
    this.showOverlay('СМЕНА НА ПАУЗЕ', title, copy, button, 'Ты всё ещё успеешь на маршрут.');
  }

  resume() {
    if (this.state !== 'paused') return;
    this.setState('playing');
    this.hideOverlay();
    this.input.setActive(true);
    this.lastFrame = 0;
  }

  activateOverlay() {
    if (this.state === 'title') this.checkpointLevel > 0 ? this.continueRun() : this.startRun();
    else if (this.state === 'win') this.startRun();
    else if (this.state === 'lose') this.retryLevel();
    else if (this.state === 'paused') this.resume();
    else if (this.state === 'levelcomplete') this.nextLevel();
  }

  showTitle() {
    this.setState('title');
    this.input.setActive(false);
    if (this.checkpointLevel > 0) {
      this.showOverlay('ПРОГРЕСС СОХРАНЁН', 'Смена<br /><em>на месте.</em>', `Открыт район ${String(this.checkpointLevel + 1).padStart(2, '0')}. Продолжим с ${LEVELS[this.checkpointLevel].name.toLowerCase()} — очки тоже сохранены.`, 'Продолжить маршрут', `Лучший результат: ${padScore(this.best)} очков`);
    } else {
      this.showOverlay('СМЕНА НАЧИНАЕТСЯ', 'Посылка', 'Три района. Девять доставок. Одни хорошие кроссовки.', 'Начать смену', 'A / D или ← / → · пробел — прыжок');
    }
  }

  continueRun() {
    this.score = this.checkpointScore;
    this.loadLevel(this.checkpointLevel);
    this.setState('playing');
    this.hideOverlay();
    this.input.setActive(true);
    this.lastFrame = 0;
  }

  retryLevel() {
    this.score = this.checkpointScore;
    this.loadLevel(this.checkpointLevel || this.levelIndex);
    this.setState('playing');
    this.hideOverlay();
    this.input.setActive(true);
    this.lastFrame = 0;
  }

  setState(state) {
    this.state = state;
    this.ui.pause.disabled = state !== 'playing' && state !== 'paused';
    this.ui.pause.setAttribute('aria-pressed', state === 'paused' ? 'true' : 'false');
    this.ui.pause.title = state === 'paused' ? 'Продолжить' : 'Пауза';
    this.ui.pause.querySelector('span').textContent = state === 'paused' ? '▶' : 'Ⅱ';
  }

  showOverlay(eyebrow, title, copy, button, hint) {
    this.ui.overlayEyebrow.textContent = eyebrow;
    this.ui.overlayTitle.innerHTML = title;
    this.ui.overlayCopy.textContent = copy;
    this.ui.overlayButton.querySelector('span').textContent = button;
    this.ui.overlayHint.textContent = hint;
    this.ui.overlay.classList.remove('is-hidden');
  }

  hideOverlay() {
    this.ui.overlay.classList.add('is-hidden');
  }

  showToast(message) {
    this.ui.toast.textContent = message;
    this.ui.toast.classList.add('visible');
    this.toastTimer = 1.7;
  }

  update(dt) {
    this.elapsed += dt;
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.ui.toast.classList.remove('visible');
    }
    this.updateMovingPlatforms();
    this.player.update(dt, this.input, this.platforms);
    this.player.x = clamp(this.player.x, 0, this.template.worldWidth - this.player.w);
    this.updateCamera(dt);
    this.updateParticles(dt);
    this.collectParcels();

    const dangerous = this.template.hazards.some((hazard) => intersects(this.player, hazard));
    if (dangerous || this.player.y > VIEW.height + 72) {
      this.loseRun(dangerous ? 'ОСТОРОЖНО: КРАЯ' : 'КРЫШИ ЗАКОНЧИЛИСЬ', dangerous ? 'Острые углы оказались быстрее. Забег можно начать заново.' : 'У города есть нижний этаж. Но маршрут — не там.');
      return;
    }

    if (this.player.x + this.player.w >= this.template.finishX) {
      if (this.parcels.every((parcel) => parcel.collected)) this.finishLevel();
      else this.showToast(`Ещё посылки: ${this.parcels.filter((parcel) => !parcel.collected).length}`);
    }
  }

  updateMovingPlatforms() {
    for (const platform of this.platforms) {
      if (!platform.motion) continue;
      const { axis, min, max, speed, phase } = platform.motion;
      const position = min + (max - min) * (0.5 + 0.5 * Math.sin(this.elapsed * speed / 42 + phase));
      if (axis === 'x') platform.x = position;
      else platform.y = position;
    }
  }

  updateCamera(dt) {
    const target = clamp(this.player.x - VIEW.width * 0.37, 0, this.template.worldWidth - VIEW.width);
    this.cameraX += (target - this.cameraX) * Math.min(1, dt * 6);
  }

  collectParcels() {
    for (const parcel of this.parcels) {
      if (parcel.collected || !intersects(this.player, parcel)) continue;
      parcel.collected = true;
      this.score += 100;
      this.spawnSpark(parcel.x + parcel.w / 2, parcel.y + parcel.h / 2, '#ffe1a0', 16);
      this.showToast('ПОСЫЛКА ДОСТАВЛЕНА  +100');
      this.updateHUD();
      this.updateBest();
    }
  }

  updateBest() {
    if (this.score <= this.best) return;
    this.best = this.score;
    this.updateBestLabel();
    this.saveProgress();
  }

  finishLevel() {
    if (this.state !== 'playing') return;
    this.score += 250;
    this.updateBest();
    this.unlocked = Math.max(this.unlocked, Math.min(LEVELS.length, this.levelIndex + 2));
    this.checkpointLevel = this.levelIndex === LEVELS.length - 1 ? 0 : this.levelIndex + 1;
    this.checkpointScore = this.score;
    this.saveProgress();
    this.input.setActive(false);
    this.lastFrame = 0;
    this.updateHUD();
    this.updateDistricts();

    if (this.levelIndex === LEVELS.length - 1) {
      this.checkpointScore = 0;
      this.checkpointLevel = 0;
      this.setState('win');
      this.showOverlay('ДОСТАВКА ВЫПОЛНЕНА', 'Весь город<br /><em>тебе должен.</em>', `Три района пройдены. Забег: ${padScore(this.score)} очков. Курьерская звезда — твоя.`, 'Ещё один забег', 'Рекорд останется на этом устройстве');
    } else {
      this.setState('levelcomplete');
      this.showOverlay('РАЙОН ЗАКРЫТ  +250', 'Хорошая<br /><em>работа.</em>', `${this.template.name} пройден. Следующий район будет чуть менее вежливым.`, 'Следующий район', 'Собери все три посылки и дойди до флажка');
    }
  }

  nextLevel() {
    if (this.state !== 'levelcomplete') return;
    this.loadLevel(this.levelIndex + 1);
    this.setState('playing');
    this.hideOverlay();
    this.input.setActive(true);
    this.lastFrame = 0;
  }

  loseRun(title, copy) {
    if (this.state !== 'playing') return;
    this.input.setActive(false);
    this.setState('lose');
    this.lastFrame = 0;
    this.showOverlay('СМЕНА ПРЕРВАНА', title, `${copy} Текущий счёт: ${padScore(this.score)}.`, 'Повторить район', 'Открытые районы и завершённые этапы сохранены');
  }

  updateHUD() {
    if (!this.template) return;
    const total = this.parcels?.length ?? 3;
    const collected = this.parcels?.filter((parcel) => parcel.collected).length ?? 0;
    const number = String(this.levelIndex + 1).padStart(2, '0');
    this.ui.levelName.innerHTML = `${number} <i>/</i> ${this.template.name}`;
    this.ui.parcelCount.textContent = `${collected}/${total}`;
    this.ui.missionParcels.textContent = `${collected} / ${total}`;
    this.ui.missionLevel.textContent = `${number} / ${String(LEVELS.length).padStart(2, '0')}`;
    this.ui.missionScore.textContent = padScore(this.score);
    this.ui.score.textContent = padScore(this.score);
    this.ui.tip.textContent = this.template.tip;
    this.ui.footerTip.textContent = collected === total ? 'Все посылки на месте — найди почтовый флажок' : 'Собери посылки и дойди до флажка';
    [...this.ui.pips.children].forEach((pip, index) => pip.classList.toggle('collected', index < collected));
    [...this.ui.progress.children].forEach((segment, index) => {
      segment.classList.toggle('active', index === this.levelIndex);
      segment.classList.toggle('done', index < this.levelIndex);
    });
  }

  updateDistricts() {
    [...this.ui.districts.children].forEach((item, index) => {
      item.classList.toggle('active', index === this.levelIndex);
      item.classList.toggle('unlocked', index < this.unlocked);
      item.classList.toggle('locked', index >= this.unlocked);
      item.classList.toggle('complete', index < this.levelIndex || (this.state === 'win' && index === this.levelIndex));
      const arrow = item.querySelector('.district-arrow');
      if (arrow) arrow.textContent = index < this.unlocked ? '↗' : '⌑';
    });
  }

  updateParticles(dt) {
    for (const particle of this.particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 280 * dt;
      particle.life -= dt;
    }
    this.particles = this.particles.filter((particle) => particle.life > 0);
  }

  spawnSpark(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.PI * 2 * i / count;
      const speed = 50 + (i % 4) * 22;
      this.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 20, life: .48 + (i % 3) * .08, maxLife: .65, color, r: 2 + (i % 3) * .6 });
    }
  }

  frame(timestamp) {
    if (this.state === 'playing') {
      if (this.lastFrame === 0) this.lastFrame = timestamp;
      const dt = Math.min((timestamp - this.lastFrame) / 1000, 0.033);
      this.lastFrame = timestamp;
      this.update(dt);
    } else {
      this.lastFrame = 0;
    }
    this.render();
    requestAnimationFrame(this.frame);
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.drawSky(ctx);
    ctx.save();
    ctx.translate(-this.cameraX, 0);
    this.drawCity(ctx);
    this.drawPlatforms(ctx);
    this.drawHazards(ctx);
    this.drawFinish(ctx);
    this.drawParcels(ctx);
    this.drawPlayer(ctx);
    this.drawParticles(ctx);
    ctx.restore();
    this.drawVignette(ctx);
    ctx.restore();
  }

  drawSky(ctx) {
    const palette = this.template.mood === 'night'
      ? ['#243448', '#4a5265', '#e29471']
      : this.template.mood === 'rain' ? ['#475969', '#83928e', '#e1a37c'] : ['#e9946f', '#f5c28f', '#f5d5a3'];
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    sky.addColorStop(0, palette[0]); sky.addColorStop(.6, palette[1]); sky.addColorStop(1, palette[2]);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    if (this.template.mood === 'night') {
      for (let i = 0; i < 48; i += 1) {
        const x = (i * 193 + 27) % VIEW.width;
        const y = (i * 71 + 23) % 255;
        ctx.fillStyle = i % 5 === 0 ? 'rgba(255,222,170,.86)' : 'rgba(255,244,216,.46)';
        ctx.beginPath(); ctx.arc(x, y, i % 6 === 0 ? 1.7 : .85, 0, Math.PI * 2); ctx.fill();
      }
    }

    const sunX = this.template.mood === 'night' ? 770 : 750;
    const sunY = this.template.mood === 'night' ? 135 : 165;
    const sunR = this.template.mood === 'night' ? 28 : 53;
    ctx.fillStyle = this.template.mood === 'night' ? 'rgba(255,210,167,.77)' : 'rgba(255,231,178,.76)';
    ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2); ctx.fill();
    if (this.template.mood !== 'night') {
      ctx.strokeStyle = 'rgba(255,244,214,.23)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(sunX, sunY, sunR + 15, 0, Math.PI * 2); ctx.stroke();
    }

    ctx.globalAlpha = .25;
    for (let i = 0; i < 5; i += 1) {
      const x = ((i * 247 - this.cameraX * .12 + this.elapsed * (this.template.mood === 'rain' ? 10 : 3)) % 1180 + 1180) % 1180 - 60;
      const y = 78 + (i % 3) * 47 + Math.sin(this.elapsed * .5 + i) * 6;
      ctx.fillStyle = '#fff0d1';
      ctx.beginPath(); ctx.ellipse(x, y, 30, 7, -.07, 0, Math.PI * 2); ctx.ellipse(x + 19, y - 4, 17, 8, -.07, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (this.template.mood === 'rain') {
      ctx.strokeStyle = 'rgba(238,245,238,.19)'; ctx.lineWidth = 1;
      for (let i = 0; i < 34; i += 1) {
        const x = (i * 83 + this.elapsed * 230) % (VIEW.width + 30) - 15;
        const y = (i * 47 + this.elapsed * 440) % VIEW.height;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 16); ctx.stroke();
      }
    }
  }

  drawCity(ctx) {
    const far = this.template.mood === 'night' ? '#343e50' : this.template.mood === 'rain' ? '#667773' : '#b16e65';
    const near = this.template.mood === 'night' ? '#293744' : this.template.mood === 'rain' ? '#526568' : '#805a5a';
    const baseY = 427;
    for (let i = 0; i < 16; i += 1) {
      const width = 72 + (i * 29 % 47);
      const x = i * 132 - ((this.cameraX * .19) % 132) - 25;
      const height = 85 + (i * 43 % 113);
      ctx.fillStyle = far;
      ctx.fillRect(x, baseY - height, width, height + 64);
      ctx.fillStyle = 'rgba(255,222,177,.28)';
      for (let col = 0; col < 3; col += 1) {
        for (let row = 0; row < Math.floor(height / 25); row += 1) {
          if ((i + col * 3 + row) % 4 === 0) continue;
          ctx.fillRect(x + 12 + col * 17, baseY - height + 13 + row * 22, 5, 8);
        }
      }
      if (i % 4 === 1) {
        ctx.strokeStyle = 'rgba(255,231,184,.45)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x + width / 2, baseY - height); ctx.lineTo(x + width / 2, baseY - height - 25); ctx.stroke();
        ctx.fillStyle = this.template.mood === 'night' ? '#f18c72' : '#f6d28c';
        ctx.beginPath(); ctx.arc(x + width / 2, baseY - height - 27, 3, 0, Math.PI * 2); ctx.fill();
      }
    }
    for (let i = 0; i < 12; i += 1) {
      const x = i * 172 - ((this.cameraX * .39) % 172) - 30;
      const w = 96 + (i * 37 % 57);
      const h = 34 + (i * 19 % 42);
      ctx.fillStyle = near;
      ctx.fillRect(x, baseY - h, w, h + 80);
      ctx.fillStyle = 'rgba(249,202,141,.45)';
      for (let col = 0; col < 4; col += 1) ctx.fillRect(x + 12 + col * 18, baseY - h + 10, 7, 8);
      ctx.fillStyle = '#d06f59';
      ctx.fillRect(x - 3, baseY - h - 5, w + 6, 6);
    }
    ctx.fillStyle = 'rgba(33,43,50,.12)'; ctx.fillRect(0, 449, VIEW.width, 111);
  }

  drawPlatforms(ctx) {
    for (const platform of this.platforms) {
      const { x, y, w, h, kind } = platform;
      const color = kind === 'moving' ? '#426c70' : kind === 'awning' ? '#4e6464' : '#344a4c';
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h + 18);
      ctx.fillStyle = kind === 'awning' ? '#f08a61' : kind === 'moving' ? '#b3cfac' : '#e7b77f';
      ctx.fillRect(x, y, w, 5);
      ctx.fillStyle = 'rgba(19,37,43,.38)';
      for (let i = 0; i < w; i += 27) ctx.fillRect(x + i + 8, y + 11, 3, 3);
      ctx.fillStyle = 'rgba(255,232,195,.28)'; ctx.fillRect(x + 5, y + 8, Math.max(0, w - 10), 1);
      if (kind === 'awning') {
        ctx.fillStyle = '#f5d19a';
        for (let i = 0; i < w; i += 22) ctx.fillRect(x + i, y + h + 3, 10, 3);
      }
      if (kind === 'moving') {
        ctx.fillStyle = 'rgba(236,245,211,.38)';
        ctx.fillRect(x + w / 2 - 8, y + 10, 16, 3);
      }
    }
  }

  drawHazards(ctx) {
    for (const hazard of this.template.hazards) {
      const count = Math.max(2, Math.floor(hazard.w / 15));
      const spikeWidth = hazard.w / count;
      ctx.fillStyle = this.template.mood === 'night' ? '#e67361' : '#d95543';
      for (let i = 0; i < count; i += 1) {
        const x = hazard.x + i * spikeWidth;
        ctx.beginPath(); ctx.moveTo(x, hazard.y + hazard.h); ctx.lineTo(x + spikeWidth * .52, hazard.y); ctx.lineTo(x + spikeWidth, hazard.y + hazard.h); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = 'rgba(251,200,161,.64)'; ctx.fillRect(hazard.x, hazard.y + hazard.h - 2, hazard.w, 2);
    }
  }

  drawFinish(ctx) {
    const x = this.template.finishX;
    const platform = this.platforms.find((item) => item.kind === 'finish');
    const y = platform?.y ?? 455;
    const flagTop = y - 91 + Math.sin(this.elapsed * 3) * 3;
    ctx.strokeStyle = '#f4e7cc'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, flagTop); ctx.stroke();
    ctx.fillStyle = this.parcels.every((parcel) => parcel.collected) ? '#a7c6a0' : '#f28a61';
    ctx.beginPath(); ctx.moveTo(x + 1, flagTop); ctx.lineTo(x + 42, flagTop + 12); ctx.lineTo(x + 1, flagTop + 25); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4e4c8'; ctx.beginPath(); ctx.arc(x, flagTop - 4, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,235,197,.55)'; ctx.fillRect(x - 23, y - 3, 47, 3);
  }

  drawParcels(ctx) {
    for (const parcel of this.parcels) {
      if (parcel.collected) continue;
      const bob = Math.sin(this.elapsed * 3.8 + parcel.id * 1.9) * 4;
      const x = parcel.x, y = parcel.y + bob;
      ctx.save();
      ctx.translate(x + 11, y + 10);
      ctx.rotate(Math.sin(this.elapsed * 2 + parcel.id) * .07);
      ctx.shadowColor = 'rgba(58,43,39,.28)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 5;
      ctx.fillStyle = '#f4d59d'; ctx.fillRect(-10, -9, 21, 19);
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#f07a55'; ctx.fillRect(-2, -9, 5, 19); ctx.fillRect(-10, -2, 21, 4);
      ctx.fillStyle = '#ffe9b7'; ctx.fillRect(-4, -12, 9, 4);
      ctx.restore();
      ctx.fillStyle = 'rgba(255,238,199,.65)';
      ctx.beginPath(); ctx.arc(parcel.x + 11, y - 9, 2, 0, Math.PI * 2); ctx.fill();
    }
  }

  drawPlayer(ctx) {
    const p = this.player;
    const step = p.grounded && Math.abs(p.vx) > 20 ? Math.sin(p.runClock * 14) : 0;
    const bob = p.grounded ? Math.abs(step) * 2 : 0;
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2 + bob;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(p.facing, 1);
    ctx.scale(1.12, 1.12);
    // Шарф на ветру.
    ctx.fillStyle = '#eb744f';
    ctx.beginPath(); ctx.moveTo(-5, -5); ctx.quadraticCurveTo(-18, -13 + Math.sin(this.elapsed * 14) * 3, -25, -6); ctx.lineTo(-15, 1); ctx.closePath(); ctx.fill();
    // Короб-рюкзак.
    ctx.fillStyle = '#cb6247'; ctx.fillRect(4, -5, 13, 17);
    ctx.fillStyle = '#f1c47f'; ctx.fillRect(7, -1, 7, 2); ctx.fillRect(9, -4, 2, 10);
    // Тело и комбинезон.
    ctx.fillStyle = '#f4dbb2';
    ctx.beginPath(); ctx.roundRect(-7, -5, 16, 20, 5); ctx.fill();
    ctx.fillStyle = '#49766d'; ctx.beginPath(); ctx.roundRect(-7, 4, 16, 12, 3); ctx.fill();
    // Ноги.
    ctx.strokeStyle = '#24363d'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-3, 14); ctx.lineTo(-5 + step * 4, 21); ctx.moveTo(5, 14); ctx.lineTo(6 - step * 4, 21); ctx.stroke();
    ctx.strokeStyle = '#f2e4c9'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-7 + step * 4, 22); ctx.lineTo(-2 + step * 4, 22); ctx.moveTo(4 - step * 4, 22); ctx.lineTo(9 - step * 4, 22); ctx.stroke();
    // Лицо, ухо и шлем.
    ctx.fillStyle = '#efbd8c'; ctx.beginPath(); ctx.arc(0, -12, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2b3439'; ctx.beginPath(); ctx.arc(4, -12, 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f17852'; ctx.beginPath(); ctx.ellipse(0, -19, 12, 7, -.06, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(-12, -20, 20, 3);
    ctx.fillStyle = '#f6d7a8'; ctx.fillRect(5, -21, 3, 3);
    ctx.restore();
  }

  drawParticles(ctx) {
    for (const particle of this.particles) {
      ctx.globalAlpha = clamp(particle.life / particle.maxLife, 0, 1);
      ctx.fillStyle = particle.color;
      ctx.beginPath(); ctx.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawVignette(ctx) {
    const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    gradient.addColorStop(0, 'rgba(35,43,49,.12)'); gradient.addColorStop(.12, 'rgba(35,43,49,0)'); gradient.addColorStop(.82, 'rgba(35,43,49,0)'); gradient.addColorStop(1, 'rgba(35,43,49,.16)');
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}
