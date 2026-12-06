/**
 * Shared motion contract for SoRa.
 *
 * Press feedback and the surface it opens use the same release/entrance
 * duration. This prevents a control from visually finishing while its menu,
 * sheet, or screen is still entering.
 */
export const motion = {
  duration: {
    instant: 90,
    fast: 140,
    standard: 220,
    emphasized: 280,
  },
  press: {
    scale: 0.975,
    downDuration: 80,
    upDuration: 220,
  },
  surface: {
    enter: 220,
    exit: 220,
  },
  navigation: {
    open: 220,
    close: 220,
  },
  paperAnimationScale: 1.1,
  entrance: {
    fromOpacity: 0.92,
    toOpacity: 1,
  },
} as const;

export type MotionTokens = typeof motion;
