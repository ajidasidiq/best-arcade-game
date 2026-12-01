// Spiders and webs: the garden's hunters. A spider drops in on a silk thread
// from the night sky, then crawls the garden floor hunting the moth's glow.
// Webs are the sticky patches spiders leave behind: they slow the moth and
// break its combo, so the moth must route around them.
import { FIELD, SPIDER, WEB } from './config.js';
import { range } from './random.js';

export const MODE_DROP = 'drop';
export const MODE_CRAWL = 'crawl';

/** A fresh spider, waiting above the garden for its thread. */
function makeSpider(random, id, wave) {
  return {
    id,
    mode: MODE_DROP,
    x: range(random, 70, FIELD.width - 70),
    y: -30,
    /** Where the thread anchors at the top of the screen. */
    anchorX: 0,
    /** The crawl direction, in radians, retargeted every so often. */
    heading: range(random, 0, Math.PI * 2),
    retarget: 0,
    speed: Math.min(SPIDER.crawlSpeed + (wave - 1) * SPIDER.crawlPerWave, SPIDER.maxCrawlSpeed),
    active: true,
  };
}

/** The garden's hunters: spiders on threads, and the webs they left. */
export function createHunters(random, wave) {
  const hunters = { spiders: [], webs: [], nextId: 1 };
  const count = Math.min(SPIDER.baseCount + (wave - 1) * SPIDER.perWave, SPIDER.maxCount);
  for (let i = 0; i < count; i += 1) {
    const spider = makeSpider(random, hunters.nextId++, wave);
    spider.anchorX = spider.x;
    hunters.spiders.push(spider);
  }
  return hunters;
}

/** How many spiders hunt at once on this wave. */
export function spiderTarget(wave) {
  return Math.min(SPIDER.baseCount + (wave - 1) * SPIDER.perWave, SPIDER.maxCount);
}

/** Add one more spider to the hunt (used when a wave begins). */
export function addSpider(hunters, random, wave) {
  const spider = makeSpider(random, hunters.nextId++, wave);
  spider.anchorX = spider.x;
  hunters.spiders.push(spider);
}

/**
 * Move every spider one step. Dropping spiders slide down their thread; once
 * they land they crawl, retargeting toward the moth's glow every couple of
 * seconds, with a wobble so no two spiders ever crawl the same line.
 */
export function moveHunters(hunters, random, moth, dt) {
  for (const spider of hunters.spiders) {
    if (!spider.active) continue;
    if (spider.mode === MODE_DROP) {
      spider.y += SPIDER.dropSpeed * dt;
      if (spider.y >= FIELD.height - 70) {
        spider.y = FIELD.height - 70;
        spider.mode = MODE_CRAWL;
      }
      continue;
    }
    spider.retarget -= dt;
    if (spider.retarget <= 0) {
      const toMoth = Math.atan2(moth.y - spider.y, moth.x - spider.x);
      spider.heading = toMoth + range(random, -0.9, 0.9);
      spider.retarget = range(random, 1.2, 2.6);
    }
    spider.x += Math.cos(spider.heading) * spider.speed * dt;
    spider.y += Math.sin(spider.heading) * spider.speed * dt;
    // Spiders stay in the garden: they turn back at the edges.
    if (spider.x < 30 || spider.x > FIELD.width - 30) {
      spider.heading = Math.PI - spider.heading;
      spider.x = Math.min(FIELD.width - 30, Math.max(30, spider.x));
    }
    if (spider.y < 80 || spider.y > FIELD.height - 40) {
      spider.heading = -spider.heading;
      spider.y = Math.min(FIELD.height - 40, Math.max(80, spider.y));
    }
  }
}

/** The spider nearest the moth, and how far away it is. */
export function nearestSpider(hunters, moth) {
  let best = null;
  let bestDistance = Infinity;
  for (const spider of hunters.spiders) {
    if (!spider.active) continue;
    const distance = Math.hypot(spider.x - moth.x, spider.y - moth.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = spider;
    }
  }
  return { spider: best, distance: bestDistance };
}

/** A spider leaves a sticky web where it crawled, if the garden can hold one. */
export function leaveWeb(hunters, spider) {
  if (hunters.webs.length >= WEB.maxCount) return;
  hunters.webs.push({ x: spider.x, y: spider.y, radius: WEB.radius, age: 0 });
}

/** Age the webs one step; old webs dry out and vanish. */
export function ageWebs(hunters, dt) {
  for (const web of hunters.webs) web.age += dt;
  hunters.webs = hunters.webs.filter((web) => web.age < 12);
}
