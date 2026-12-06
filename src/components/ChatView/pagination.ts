/**
 * Run an older-message page request while guaranteeing the loading indicator
 * is released even when the repository/network rejects the request.
 */
export async function loadNextPageSafely(
  loadPage: () => Promise<void>,
  setLoading: (loading: boolean) => void,
  onError: (error: unknown) => void,
  inFlight: {current: boolean},
): Promise<boolean> {
  // React state updates land on the next render. FlatList may fire
  // onEndReached several times before then, so use a mutable lock to make
  // the single-flight guarantee synchronous.
  if (inFlight.current) {
    return false;
  }
  inFlight.current = true;
  setLoading(true);
  try {
    await loadPage();
    return true;
  } catch (error) {
    onError(error);
    return false;
  } finally {
    inFlight.current = false;
    setLoading(false);
  }
}
