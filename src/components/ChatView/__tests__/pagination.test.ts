import {loadNextPageSafely} from '../pagination';

describe('loadNextPageSafely', () => {
  it('sets and clears the loading state when the page loads', async () => {
    const setLoading = jest.fn();
    const onError = jest.fn();
    const loadPage = jest.fn().mockResolvedValue(undefined);
    const inFlight = {current: false};

    await expect(loadNextPageSafely(loadPage, setLoading, onError, inFlight)).resolves.toBe(true);

    expect(setLoading.mock.calls).toEqual([[true], [false]]);
    expect(loadPage).toHaveBeenCalledTimes(1);
    expect(onError).not.toHaveBeenCalled();
    expect(inFlight.current).toBe(false);
  });

  it('clears loading and reports the failure when the page request rejects', async () => {
    const setLoading = jest.fn();
    const onError = jest.fn();
    const failure = new Error('offline');
    const loadPage = jest.fn().mockRejectedValue(failure);
    const inFlight = {current: false};

    await expect(loadNextPageSafely(loadPage, setLoading, onError, inFlight)).resolves.toBe(false);

    expect(setLoading.mock.calls).toEqual([[true], [false]]);
    expect(onError).toHaveBeenCalledWith(failure);
    expect(inFlight.current).toBe(false);
  });

  it('allows only one overlapping page request', async () => {
    const setLoading = jest.fn();
    const onError = jest.fn();
    const inFlight = {current: false};
    let resolvePage: (() => void) | undefined;
    const loadPage = jest.fn(
      () => new Promise<void>(resolve => { resolvePage = resolve; }),
    );

    const first = loadNextPageSafely(loadPage, setLoading, onError, inFlight);
    expect(inFlight.current).toBe(true);

    await expect(
      loadNextPageSafely(loadPage, setLoading, onError, inFlight),
    ).resolves.toBe(false);
    expect(loadPage).toHaveBeenCalledTimes(1);
    expect(setLoading.mock.calls).toEqual([[true]]);

    resolvePage?.();
    await expect(first).resolves.toBe(true);
    expect(setLoading.mock.calls).toEqual([[true], [false]]);
    expect(inFlight.current).toBe(false);
    expect(onError).not.toHaveBeenCalled();
  });
});
