import {getStreamingScrollPolicy} from '../scrollPolicy';

describe('streaming scroll policy', () => {
  it('does not keep a streaming anchor after generation ends', () => {
    expect(getStreamingScrollPolicy(false, true)).toBeUndefined();
    expect(getStreamingScrollPolicy(false, false)).toBeUndefined();
  });

  it('follows new tokens when the reader is already at the latest message', () => {
    expect(getStreamingScrollPolicy(true, true)).toEqual({
      minIndexForVisible: 1,
      autoscrollToTopThreshold: 20,
    });
  });

  it('preserves the visible message without pulling an older reader to latest', () => {
    expect(getStreamingScrollPolicy(true, false)).toEqual({
      minIndexForVisible: 1,
    });
  });
});
