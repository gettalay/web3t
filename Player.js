import { resolvePlatformCollision } from './collision.js';

export class Player {
  constructor(spawn) {
    this.w = 31;
    this.h = 42;
    this.spawn = { ...spawn };
    this.reset(spawn);
  }

  reset(spawn = this.spawn) {
    this.x = spawn.x;
    this.y = spawn.y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.grounded = true;
    this.runClock = 0;
    this.previous = { x: this.x, y: this.y };
  }

  update(dt, input, platforms) {
    this.previous = { x: this.x, y: this.y };
    const direction = input.axis();
    const maxSpeed = 292;
    const acceleration = this.grounded ? 1780 : 1110;

    if (direction !== 0) {
      this.vx += direction * acceleration * dt;
      this.facing = direction;
    } else {
      this.vx *= Math.exp(-(this.grounded ? 9 : 2.3) * dt);
      if (Math.abs(this.vx) < 3) this.vx = 0;
    }
    this.vx = Math.max(-maxSpeed, Math.min(maxSpeed, this.vx));

    if (input.consumeJump() && this.grounded) {
      this.vy = -620;
      this.grounded = false;
    }
    // Удержание слегка продлевает только начатый с опоры прыжок, не создавая второго.
    if (input.isJumpHeld() && this.vy < -175) this.vy -= 570 * dt;
    this.vy = Math.min(790, this.vy + 1550 * dt);

    this.x += this.vx * dt;
    resolvePlatformCollision(this, platforms, this.previous, 'x');

    this.y += this.vy * dt;
    resolvePlatformCollision(this, platforms, this.previous, 'y');
    this.runClock += dt * Math.min(1, Math.abs(this.vx) / 130);
  }
}
