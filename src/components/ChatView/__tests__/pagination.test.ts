import {loadNextPageSafely} from '../pagination';

describe('loadNextPageSafely', () => {
  it('sets and clears the loading state when the page loads', async () => {
    const setLoading = jest.fn();
    const onError = jest.fn();
    const loadPage = jest.fn().mockResolvedValue(undefined);

    await expect(loadNextPageSafely(loadPage, setLoading, onError)).resolves.toBe(true);

    expect(setLoading.mock.calls).toEqual([[true], [false]]);
    expect(loadPage).toHaveBeenCalledTimes(1);
    expect(onError).not.toHaveBeenCalled();
  });

  it('clears loading and reports the failure when the page request rejects', async () => {
    const setLoading = jest.fn();
    const onError = jest.fn();
    const failure = new Error('offline');
    const loadPage = jest.fn().mockRejectedValue(failure);

    await expect(loadNextPageSafely(loadPage, setLoading, onError)).resolves.toBe(false);

    expect(setLoading.mock.calls).toEqual([[true], [false]]);
    expect(onError).toHaveBeenCalledWith(failure);
  });
});
