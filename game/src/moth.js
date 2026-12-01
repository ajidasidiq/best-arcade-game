// The moth itself: where it is, how fast it flies, and what slows it down.
// Movement is acceleration with drag, so the moth answers in the same frame
// you steer it and glides to a stop when you let go.
import { FIELD, MOTH } from './config.js';

/** A fresh moth, hovering at the garden's centre, wings still. */
export function createMoth() {
  return {
    x: FIELD.width / 2,
    y: FIELD.height / 2,
    vx: 0,
    vy: 0,
    /** The direction the moth faces, in radians: it turns toward its motion. */
    angle: -Math.PI / 2,
    /** Wing flap phase: wings beat faster the faster the moth flies. */
    flap: 0,
    /** Seconds of web-slow left (0 when the moth is free). */
    slowed: 0,
  };
}

/**
 * Steer the moth for one step. `steer` is a unit vector (or zero); `slow`
 * halves the top speed while a web holds the moth.
 */
export function moveMoth(moth, steer, dt) {
  const topSpeed = moth.slowed > 0 ? MOTH.maxSpeed * 0.5 : MOTH.maxSpeed;
  moth.vx += steer.x * MOTH.accel * dt;
  moth.vy += steer.y * MOTH.accel * dt;
  // Drag pulls the velocity back toward still, and caps it at the top speed.
  const drag = Math.exp(-MOTH.drag * dt);
  moth.vx *= drag;
  moth.vy *= drag;
  const speed = Math.hypot(moth.vx, moth.vy);
  if (speed > topSpeed) {
    moth.vx = (moth.vx / speed) * topSpeed;
    moth.vy = (moth.vy / speed) * topSpeed;
  }
  moth.x += moth.vx * dt;
  moth.y += moth.vy * dt;
  // The garden's edges are soft walls: the moth bounces off them, wings first.
  if (moth.x < MOTH.radius) {
    moth.x = MOTH.radius;
    moth.vx = Math.abs(moth.vx) * 0.5;
  }
  if (moth.x > FIELD.width - MOTH.radius) {
    moth.x = FIELD.width - MOTH.radius;
    moth.vx = -Math.abs(moth.vx) * 0.5;
  }
  if (moth.y < MOTH.radius) {
    moth.y = MOTH.radius;
    moth.vy = Math.abs(moth.vy) * 0.5;
  }
  if (moth.y > FIELD.height - MOTH.radius) {
    moth.y = FIELD.height - MOTH.radius;
    moth.vy = -Math.abs(moth.vy) * 0.5;
  }
  // Face the way it flies, and flap harder the faster it goes.
  const moving = Math.hypot(moth.vx, moth.vy);
  if (moving > 20) {
    const target = Math.atan2(moth.vy, moth.vx);
    let diff = target - moth.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    moth.angle += diff * Math.min(1, dt * 14);
  }
  moth.flap += dt * (4 + moving / 28);
  if (moth.slowed > 0) moth.slowed = Math.max(0, moth.slowed - dt);
}
