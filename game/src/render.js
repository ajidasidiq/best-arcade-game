// Everything Mothlight draws, on one canvas scaled to the 1280x720 field.
// The HUD is always on top: the score at the top centre, the lives as moth
// wings in the top-left corner, the wave number at the top right, and the
// combo chain under the score. The game over screen shows the final score,
// the wave reached, and why the moth fell.
import { FIELD, FONT, MOTH, PALETTE, PETAL, SPIDER } from './config.js';
import { bobOffset } from './spores.js';
import { MODE_DROP } from './spiders.js';
import { quotaFor } from './waves.js';
import { comboMultiplier, waveProgress } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

// Ninety stars, placed once by a tiny hash so the night sky never moves.
const STARS = [];
{
  let seed = 1234567;
  for (let i = 0; i < 90; i += 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const x = (seed / 4294967296) * FIELD.width;
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const y = (seed / 4294967296) * 430;
    seed = (seed * 1664525 + 1013904223) >>> 0;
    STARS.push({ x, y, size: 0.6 + (seed / 4294967296) * 1.7, twinkle: (seed % 100) / 100 });
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const scale = Math.min(canvas.clientWidth / FIELD.width, canvas.clientHeight / FIELD.height);
    canvas.width = Math.round(FIELD.width * scale * window.devicePixelRatio);
    canvas.height = Math.round(FIELD.height * scale * window.devicePixelRatio);
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  }

  function drawBackground(time) {
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, PALETTE.nightDeep);
    sky.addColorStop(0.7, PALETTE.night);
    sky.addColorStop(1, '#101a33');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Stars, twinkling slowly.
    for (const star of STARS) {
      const alpha = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.7 + star.twinkle * 6));
      ctx.globalAlpha = alpha * 0.8;
      ctx.fillStyle = PALETTE.star;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
    // The moon, high on the right, with a soft halo.
    const moonGlow = ctx.createRadialGradient(1120, 110, 10, 1120, 110, 110);
    moonGlow.addColorStop(0, 'rgba(245, 238, 218, 0.5)');
    moonGlow.addColorStop(1, 'rgba(245, 238, 218, 0)');
    ctx.fillStyle = moonGlow;
    ctx.fillRect(1000, 0, 240, 230);
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(1120, 110, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(200, 190, 150, 0.5)';
    ctx.beginPath();
    ctx.arc(1106, 100, 9, 0, Math.PI * 2);
    ctx.arc(1132, 122, 6, 0, Math.PI * 2);
    ctx.fill();
    // The garden floor: dark grass with a lighter edge the moth flies above.
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, FIELD.height - 56, FIELD.width, 56);
    ctx.fillStyle = PALETTE.grassEdge;
    ctx.fillRect(0, FIELD.height - 56, FIELD.width, 5);
    ctx.strokeStyle = 'rgba(29, 74, 44, 0.9)';
    ctx.lineWidth = 2;
    for (let x = 20; x < FIELD.width; x += 46) {
      const lean = Math.sin(x * 0.05 + time * 0.5) * 4;
      ctx.beginPath();
      ctx.moveTo(x, FIELD.height - 56);
      ctx.quadraticCurveTo(x + lean, FIELD.height - 72, x + lean * 2, FIELD.height - 78);
      ctx.stroke();
    }
  }

  function drawWebs(state) {
    for (const web of state.hunters.webs) {
      const fade = Math.max(0, 1 - web.age / 12);
      ctx.globalAlpha = 0.5 * fade;
      ctx.strokeStyle = PALETTE.web;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const angle = (i / 8) * Math.PI * 2;
        ctx.moveTo(web.x, web.y);
        ctx.lineTo(web.x + Math.cos(angle) * web.radius, web.y + Math.sin(angle) * web.radius);
      }
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(web.x, web.y, web.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function drawSpores(state) {
    for (const item of state.pantry.items) {
      if (!item.active) continue;
      const y = item.baseY + bobOffset(item, state.time);
      const fade = item.age > item.lifetime - 3 ? Math.max(0.25, (item.lifetime - item.age) / 3) : 1;
      ctx.globalAlpha = fade;
      if (item.kind === 'petal') {
        const glow = ctx.createRadialGradient(item.x, y, 2, item.x, y, 34);
        glow.addColorStop(0, 'rgba(255, 210, 62, 0.55)');
        glow.addColorStop(1, 'rgba(255, 210, 62, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(item.x - 34, y - 34, 68, 68);
        // Five golden petals around a bright core.
        ctx.fillStyle = PALETTE.petal;
        for (let i = 0; i < 5; i += 1) {
          const angle = (i / 5) * Math.PI * 2 + state.time * 0.6;
          ctx.beginPath();
          ctx.ellipse(item.x + Math.cos(angle) * 9, y + Math.sin(angle) * 9, 7, 4.5, angle, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = PALETTE.petalCore;
        ctx.beginPath();
        ctx.arc(item.x, y, 6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const glow = ctx.createRadialGradient(item.x, y, 2, item.x, y, 26);
        glow.addColorStop(0, 'rgba(125, 255, 176, 0.5)');
        glow.addColorStop(1, 'rgba(125, 255, 176, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(item.x - 26, y - 26, 52, 52);
        ctx.fillStyle = PALETTE.spore;
        ctx.beginPath();
        ctx.arc(item.x, y, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PALETTE.sporeCore;
        ctx.beginPath();
        ctx.arc(item.x, y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawSpiders(state) {
    for (const spider of state.hunters.spiders) {
      if (!spider.active) continue;
      const near = Math.hypot(spider.x - state.moth.x, spider.y - state.moth.y);
      const danger = near < SPIDER.warnRadius;
      if (spider.mode === MODE_DROP) {
        // The silk thread, from the top of the night down to the spider.
        ctx.strokeStyle = PALETTE.silk;
        ctx.globalAlpha = 0.8;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(spider.anchorX, 0);
        ctx.lineTo(spider.x, spider.y);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (danger) {
        // The warning ring: the eye stays on the nearest threat.
        ctx.globalAlpha = 0.35 + 0.2 * Math.sin(state.time * 8);
        ctx.strokeStyle = PALETTE.danger;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(spider.x, spider.y, SPIDER.radius + 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      // Eight legs, two body segments, and two red eyes that face the moth.
      ctx.strokeStyle = PALETTE.spiderDark;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      const legSwing = Math.sin(state.time * 6 + spider.id) * 4;
      for (let side = -1; side <= 1; side += 2) {
        for (let leg = 0; leg < 4; leg += 1) {
          const spread = (leg - 1.5) * 9;
          ctx.beginPath();
          ctx.moveTo(spider.x + side * 8, spider.y + spread * 0.4);
          ctx.lineTo(spider.x + side * 20, spider.y + spread + legSwing * (leg % 2 ? 1 : -1));
          ctx.stroke();
        }
      }
      ctx.fillStyle = PALETTE.spider;
      ctx.beginPath();
      ctx.ellipse(spider.x, spider.y, 15, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.spiderDark;
      ctx.beginPath();
      ctx.arc(spider.x + 12, spider.y, 8, 0, Math.PI * 2);
      ctx.fill();
      const eyeAngle = Math.atan2(state.moth.y - spider.y, state.moth.x - spider.x);
      ctx.fillStyle = '#ff5b6e';
      for (const offset of [-3, 3]) {
        ctx.beginPath();
        ctx.arc(
          spider.x + 14 + Math.cos(eyeAngle) * 3 + Math.cos(eyeAngle + Math.PI / 2) * offset,
          spider.y + Math.sin(eyeAngle) * 3 + Math.sin(eyeAngle + Math.PI / 2) * offset,
          2.2, 0, Math.PI * 2,
        );
        ctx.fill();
      }
    }
  }

  function drawMoth(state) {
    const moth = state.moth;
    // While invulnerable the moth flashes: a hit is never a mystery.
    if (state.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0) return;
    const glow = ctx.createRadialGradient(moth.x, moth.y, 4, moth.x, moth.y, 54);
    glow.addColorStop(0, 'rgba(255, 233, 168, 0.4)');
    glow.addColorStop(1, 'rgba(255, 233, 168, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(moth.x - 54, moth.y - 54, 108, 108);
    ctx.save();
    ctx.translate(moth.x, moth.y);
    ctx.rotate(moth.angle);
    const flap = Math.sin(moth.flap) * 0.55;
    // Two wings, beating: upper wings amber, lower wings a deeper orange.
    for (const side of [-1, 1]) {
      ctx.fillStyle = PALETTE.mothWing;
      ctx.beginPath();
      ctx.ellipse(-4, side * 13, 20, 11 * (1 - flap * 0.45), -side * (0.5 + flap * 0.5), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.mothWingEdge;
      ctx.beginPath();
      ctx.ellipse(6, side * 9, 12, 7 * (1 - flap * 0.45), -side * (0.4 + flap * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    // The body: a dark capsule with two pale antennae.
    ctx.fillStyle = PALETTE.mothBody;
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.mothBody;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(13, -3);
    ctx.quadraticCurveTo(22, -8, 26, -5);
    ctx.moveTo(13, 3);
    ctx.quadraticCurveTo(22, 8, 26, 5);
    ctx.stroke();
    ctx.restore();
  }

  function drawPopups(state) {
    ctx.textAlign = 'center';
    ctx.font = `700 16px ${FONT}`;
    for (const popup of state.popups) {
      ctx.globalAlpha = Math.max(0, 1 - popup.age / 1.1);
      ctx.fillStyle = popup.colour;
      ctx.fillText(popup.text, popup.x, popup.y - popup.age * 34);
    }
    ctx.globalAlpha = 1;
  }

  function drawBanner(state) {
    if (state.bannerTimer <= 0) return;
    ctx.globalAlpha = Math.min(1, state.bannerTimer);
    ctx.textAlign = 'center';
    ctx.font = `800 44px ${FONT}`;
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(state.banner, FIELD.width / 2, 330);
    ctx.globalAlpha = 1;
  }

  function drawHud(state, best) {
    // Top bar: a dark strip so the score reads over any background.
    ctx.fillStyle = 'rgba(7, 10, 26, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, 64);
    // Lives, top left: one wing per life, dimmed as lives are lost.
    ctx.textAlign = 'left';
    ctx.font = `700 15px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('LIVES', 24, 26);
    for (let i = 0; i < 3; i += 1) {
      const x = 34 + i * 34;
      const y = 46;
      ctx.globalAlpha = i < state.lives ? 1 : 0.25;
      ctx.fillStyle = PALETTE.mothWing;
      ctx.beginPath();
      ctx.ellipse(x, y, 11, 7, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.mothWingEdge;
      ctx.beginPath();
      ctx.ellipse(x + 8, y + 3, 7, 4.5, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Score, top centre, with the wave progress bar beneath it.
    ctx.textAlign = 'center';
    ctx.font = `800 34px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 40);
    const progress = waveProgress(state);
    ctx.fillStyle = 'rgba(154, 163, 199, 0.35)';
    ctx.fillRect(FIELD.width / 2 - 90, 50, 180, 5);
    ctx.fillStyle = PALETTE.spore;
    ctx.fillRect(FIELD.width / 2 - 90, 50, 180 * progress, 5);
    // Combo chain, under the score: it only shows while a chain is running.
    const combo = comboMultiplier(state);
    if (combo > 1) {
      ctx.font = `800 17px ${FONT}`;
      ctx.fillStyle = PALETTE.gold;
      ctx.fillText(`COMBO x${combo}`, FIELD.width / 2, 82);
    }
    // Wave, top right, with the quota count under it.
    ctx.textAlign = 'right';
    ctx.font = `800 26px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`WAVE ${state.wave}`, FIELD.width - 24, 38);
    ctx.font = `600 14px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`${state.eatenThisWave}/${quotaFor(state.wave)} spores`, FIELD.width - 24, 58);
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(7, 10, 26, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.font = `800 84px ${FONT}`;
    ctx.fillStyle = PALETTE.mothGlow;
    ctx.fillText('MOTHLIGHT', FIELD.width / 2, 260);
    ctx.font = `600 24px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('Eat the glowing spores. Chain them for combos. Dodge the spiders.', FIELD.width / 2, 310);
    ctx.font = `600 19px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('WASD or arrows to fly — or hold the mouse to steer toward it', FIELD.width / 2, 352);
    ctx.fillText('Golden moonpetals are worth 50, but they bloom beside spiders', FIELD.width / 2, 382);
    ctx.fillText('Space or click to start  ·  P to pause  ·  M to mute', FIELD.width / 2, 430);
    if (best > 0) {
      ctx.font = `700 20px ${FONT}`;
      ctx.fillStyle = PALETTE.gold;
      ctx.fillText(`BEST  ${best}`, FIELD.width / 2, 480);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(7, 10, 26, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.font = `800 56px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('PAUSED', FIELD.width / 2, 350);
    ctx.font = `600 20px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('P or Space to keep flying', FIELD.width / 2, 392);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(7, 10, 26, 0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.font = `800 64px ${FONT}`;
    ctx.fillStyle = PALETTE.danger;
    ctx.fillText('GAME OVER', FIELD.width / 2, 240);
    ctx.font = `600 21px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(state.lastDeath || 'The night caught up with you.', FIELD.width / 2, 284);
    ctx.font = `800 44px ${FONT}`;
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(`FINAL SCORE  ${state.score}`, FIELD.width / 2, 360);
    ctx.font = `600 21px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(
      `Wave ${state.wave}  ·  Best combo x${state.bestCombo}  ·  ${state.petals} moonpetals  ·  ${state.nearMisses} close calls`,
      FIELD.width / 2, 404,
    );
    if (state.score >= best && state.score > 0) {
      ctx.font = `800 22px ${FONT}`;
      ctx.fillStyle = PALETTE.gold;
      ctx.fillText('NEW BEST!', FIELD.width / 2, 448);
    } else if (best > 0) {
      ctx.font = `600 20px ${FONT}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(`Best  ${best}`, FIELD.width / 2, 448);
    }
    ctx.font = `600 20px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('Press R, Space or click to fly again', FIELD.width / 2, 500);
  }

  return {
    fit,
    /** Paint the world on `screen`, with `best` for the title and game-over screens. */
    draw(state, screen, best) {
      fit();
      drawBackground(state.time);
      drawWebs(state);
      drawSpores(state);
      drawSpiders(state);
      drawMoth(state);
      drawPopups(state);
      if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
        drawHud(state, best);
        drawBanner(state);
        if (screen === SCREEN_PAUSED) drawPaused();
      } else if (screen === SCREEN_TITLE) {
        drawHud(state, best);
        drawTitle(state, best);
      } else if (screen === SCREEN_OVER) {
        drawHud(state, best);
        drawOver(state, best);
      }
    },
  };
}
