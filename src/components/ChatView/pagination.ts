/**
 * Run an older-message page request while guaranteeing the loading indicator
 * is released even when the repository/network rejects the request.
 */
export async function loadNextPageSafely(
  loadPage: () => Promise<void>,
  setLoading: (loading: boolean) => void,
  onError: (error: unknown) => void,
): Promise<boolean> {
  setLoading(true);
  try {
    await loadPage();
    return true;
  } catch (error) {
    onError(error);
    return false;
  } finally {
    setLoading(false);
  }
}
