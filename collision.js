export function intersects(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function resolvePlatformCollision(player, platforms, previous, axis) {
  if (axis === 'x') {
    // Не позволяем пройти сквозь бок платформы при быстром горизонтальном движении.
    for (const platform of platforms) {
      if (!intersects(player, platform)) continue;
      if (player.vx > 0) player.x = platform.x - player.w;
      else if (player.vx < 0) player.x = platform.x + platform.w;
      player.vx = 0;
    }
    return;
  }

  player.grounded = false;
  for (const platform of platforms) {
    const horizontalOverlap = player.x + player.w > platform.x + 1 && player.x < platform.x + platform.w - 1;
    if (!horizontalOverlap) continue;

    const oldBottom = previous.y + player.h;
    const newBottom = player.y + player.h;
    const oldTop = previous.y;
    const newTop = player.y;

    // Проверка через предыдущее положение не даёт проскочить сквозь платформу.
    if (player.vy >= 0 && oldBottom <= platform.y + 7 && newBottom >= platform.y) {
      player.y = platform.y - player.h;
      player.vy = 0;
      player.grounded = true;
    } else if (player.vy < 0 && oldTop >= platform.y + platform.h - 1 && newTop <= platform.y + platform.h) {
      player.y = platform.y + platform.h;
      player.vy = 0;
    }
  }
}
