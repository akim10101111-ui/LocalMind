/**
 * Shared motion contract for SoRa.
 *
 * Press feedback and the surface it opens use the same release/entrance
 * duration. This prevents a control from visually finishing while its menu,
 * sheet, or screen is still entering.
 */
export const motion = {
  duration: {
    instant: 100,
    fast: 160,
    standard: 260,
    emphasized: 360,
  },
  press: {
    scale: 0.975,
    downDuration: 90,
    // Release and surface entrance finish together; never outlast the UI.
    upDuration: 320,
  },
  surface: {
    enter: 320,
    exit: 280,
  },
  navigation: {
    open: 320,
    close: 280,
  },
  paperAnimationScale: 1.2,
  entrance: {
    fromOpacity: 0.92,
    toOpacity: 1,
  },
} as const;

export type MotionTokens = typeof motion;
