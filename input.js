const KEY_MAP = new Map([
  ['ArrowLeft', 'left'], ['KeyA', 'left'],
  ['ArrowRight', 'right'], ['KeyD', 'right'],
  ['Space', 'jump'], ['ArrowUp', 'jump'], ['KeyW', 'jump']
]);

export class Input {
  constructor() {
    this.held = new Set();
    this.jumpPressed = false;
    this.active = false;
    this.onKeyDown = (event) => {
      const action = KEY_MAP.get(event.code);
      if (!action || !this.active) return;
      event.preventDefault();
      if (action === 'jump' && !this.held.has(action)) this.jumpPressed = true;
      this.held.add(action);
    };
    this.onKeyUp = (event) => {
      const action = KEY_MAP.get(event.code);
      if (!action) return;
      event.preventDefault();
      this.held.delete(action);
    };
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp, { passive: false });
    window.addEventListener('blur', () => this.clear());

    for (const button of document.querySelectorAll('[data-control]')) {
      const action = button.dataset.control;
      const press = (event) => {
        event.preventDefault();
        button.setPointerCapture?.(event.pointerId);
        if (action === 'jump' && !this.held.has('jump')) this.jumpPressed = true;
        this.held.add(action);
        button.classList.add('is-pressed');
      };
      const release = (event) => {
        event.preventDefault();
        this.held.delete(action);
        button.classList.remove('is-pressed');
      };
      button.addEventListener('pointerdown', press);
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave']) {
        button.addEventListener(type, release);
      }
      button.addEventListener('contextmenu', (event) => event.preventDefault());
    }
  }

  setActive(value) {
    this.active = value;
    if (!value) this.clear();
  }

  axis() {
    return Number(this.held.has('right')) - Number(this.held.has('left'));
  }

  isJumpHeld() {
    return this.held.has('jump');
  }

  consumeJump() {
    const pressed = this.jumpPressed;
    this.jumpPressed = false;
    return pressed;
  }

  clear() {
    this.held.clear();
    this.jumpPressed = false;
    document.querySelectorAll('[data-control].is-pressed').forEach((button) => button.classList.remove('is-pressed'));
  }
}
