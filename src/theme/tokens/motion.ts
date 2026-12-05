/**
 * Shared motion tokens for SoRa.
 *
 * Keep all decorative transitions subtle and short so motion feels consistent
 * without slowing down chat, navigation, or message interactions.
 */
export const motion = {
  duration: {
    instant: 100,
    fast: 160,
    standard: 220,
    emphasized: 280,
  },
  press: {
    scale: 0.99,
    friction: 8,
    tension: 100,
  },
  entrance: {
    fromOpacity: 0.92,
    toOpacity: 1,
  },
} as const;

export type MotionTokens = typeof motion;
