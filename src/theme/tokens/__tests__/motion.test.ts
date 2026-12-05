import {motion} from '../motion';

describe('SoRa motion tokens', () => {
  it('uses a predictable progression of transition durations', () => {
    expect(motion.duration.instant).toBeLessThan(motion.duration.fast);
    expect(motion.duration.fast).toBeLessThan(motion.duration.standard);
    expect(motion.duration.standard).toBeLessThan(motion.duration.emphasized);
  });

  it('keeps touch feedback subtle and reversible', () => {
    expect(motion.press.scale).toBeGreaterThan(0.95);
    expect(motion.press.scale).toBeLessThan(1);
    expect(motion.press.friction).toBeGreaterThan(0);
    expect(motion.press.tension).toBeGreaterThan(0);
  });

  it('uses a restrained opacity transition for appearance changes', () => {
    expect(motion.entrance.fromOpacity).toBeGreaterThan(0.85);
    expect(motion.entrance.fromOpacity).toBeLessThan(motion.entrance.toOpacity);
    expect(motion.entrance.toOpacity).toBe(1);
  });
});
