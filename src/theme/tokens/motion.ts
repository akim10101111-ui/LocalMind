/**
 * Shared motion contract for SoRa.
 *
 * Press feedback and the surface it opens use the same release/entrance
 * duration. This prevents a control from visually finishing while its menu,
 * sheet, or screen is still entering.
 */
export const motion = {
  duration: {
    instant: 80,
    fast: 140,
    standard: 200,
    emphasized: 280,
  },
  press: {
    scale: 0.985,
    downDuration: 70,
    // Short release keeps controls responsive without racing the surface.
    upDuration: 200,
  },
  surface: {
    enter: 200,
    exit: 180,
  },
  navigation: {
    open: 200,
    close: 180,
  },
  paperAnimationScale: 1.2,
  entrance: {
    fromOpacity: 0.96,
    toOpacity: 1,
  },
} as const;

export type MotionTokens = typeof motion;
