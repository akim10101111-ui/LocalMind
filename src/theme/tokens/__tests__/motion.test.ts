import {motion} from '../motion';

describe('SoRa motion tokens', () => {
  it('uses a predictable progression of transition durations', () => {
    expect(motion.duration.instant).toBeLessThan(motion.duration.fast);
    expect(motion.duration.fast).toBeLessThan(motion.duration.standard);
    expect(motion.duration.standard).toBeLessThan(motion.duration.emphasized);
  });

  it('keeps touch feedback subtle and synchronizes it with the opened surface', () => {
    expect(motion.press.scale).toBeGreaterThan(0.95);
    expect(motion.press.scale).toBeLessThan(1);
    expect(motion.press.downDuration).toBeLessThan(motion.press.upDuration);
    expect(motion.press.upDuration).toBe(motion.surface.enter);
    expect(motion.surface.enter).toBe(motion.duration.standard);
    expect(motion.surface.enter).toBeGreaterThan(motion.duration.fast);
    expect(motion.surface.exit).toBe(motion.navigation.close);
    expect(motion.navigation.open).toBe(motion.surface.enter);
    expect(motion.paperAnimationScale).toBeGreaterThan(0);
    expect(motion.paperAnimationScale).toBeLessThanOrEqual(1.2);
  });

  it('uses a restrained opacity transition for appearance changes', () => {
    expect(motion.entrance.fromOpacity).toBeGreaterThan(0.85);
    expect(motion.entrance.fromOpacity).toBeLessThan(motion.entrance.toOpacity);
    expect(motion.entrance.toOpacity).toBe(1);
  });
});
