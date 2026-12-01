// A small seeded random number generator (sfc32): the same seed gives the same
// garden, which is what makes the screenshot scenes repeatable. The seed is
// hashed once at creation so neighbouring seeds grow unrelated gardens.
export function createRandom(seed) {
  let a = (seed | 0) ^ 0x9e3779b9;
  let b = (seed | 0) ^ 0x85ebca6b;
  let c = (seed | 0) ^ 0xc2b2ae35;
  let d = seed | 0;
  const nextUint = () => {
    const t = (a + b) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0;
    const out = (t + d) | 0;
    c = (c + out) | 0;
    return out >>> 0;
  };
  // Warm up so the first values are not visibly correlated with the seed.
  for (let i = 0; i < 12; i += 1) nextUint();
  return function random() {
    return nextUint() / 4294967296;
  };
}

/** A value in [min, max) from a random function. */
export function range(random, min, max) {
  return min + random() * (max - min);
}

/** A random integer in [min, max] from a random function. */
export function rangeInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/** Pick one entry of an array. */
export function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}
