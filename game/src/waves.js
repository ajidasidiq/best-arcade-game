// Waves: how the garden escalates. Each wave is a quota of spores to eat;
// finishing one earns a breather, a banner, and a harder garden: more spiders,
// faster crawls, more spores to chase, and a fresh spore pattern scattered
// across the field.
import { WAVE } from './config.js';

/** The wave counter's first wave. */
export function firstWave() {
  return 1;
}

/** Spores to eat to finish this wave. */
export function quotaFor(wave) {
  return WAVE.quotaBase + (wave - 1) * WAVE.quotaPerWave;
}

/** A short name for the wave, shown in its banner. */
export function waveName(wave) {
  const names = [
    'First Light',
    'Dewfall',
    'Spider Moon',
    'Thick Night',
    'The Long Dark',
    'Mothstorm',
  ];
  return names[Math.min(wave - 1, names.length - 1)];
}

/** Points for finishing a wave: the wave number times ten, plus a life bonus. */
export function waveBonus(wave, livesLeft) {
  return wave * 10 + livesLeft * 25;
}
