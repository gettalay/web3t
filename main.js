import { Game } from './Game.js';
import { Input } from './input.js';

const byId = (id) => document.getElementById(id);
const input = new Input();
const ui = {
  best: byId('best-score'),
  pause: byId('pause-button'),
  overlay: byId('game-overlay'),
  overlayEyebrow: byId('overlay-eyebrow'),
  overlayTitle: byId('overlay-title'),
  overlayCopy: byId('overlay-copy'),
  overlayButton: byId('overlay-button'),
  overlayHint: byId('overlay-hint'),
  toast: byId('game-toast'),
  levelName: byId('level-name'),
  parcelCount: byId('parcel-count'),
  missionParcels: byId('mission-parcels'),
  missionLevel: byId('mission-level'),
  missionScore: byId('mission-score'),
  score: byId('score-display'),
  tip: byId('mission-tip'),
  footerTip: byId('footer-tip'),
  pips: byId('parcel-pips'),
  progress: byId('level-progress'),
  districts: byId('district-list')
};

const game = new Game(byId('game-canvas'), input, ui);
ui.overlayButton.addEventListener('click', () => game.activateOverlay());
ui.pause.addEventListener('click', () => game.togglePause());
byId('restart-button').addEventListener('click', () => game.startRun());

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    input.clear();
    game.pause();
  }
});
window.addEventListener('pagehide', () => input.clear());
