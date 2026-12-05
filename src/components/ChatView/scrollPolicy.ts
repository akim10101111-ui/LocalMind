/**
 * Keep a stable visible anchor during streaming. Only follow the inverted list
 * automatically when the reader was already at the newest edge.
 */
export const getStreamingScrollPolicy = (
  isStreaming: boolean,
  isFollowingLatest: boolean,
): {minIndexForVisible: number; autoscrollToTopThreshold?: number} | undefined => {
  if (!isStreaming) return undefined;
  return isFollowingLatest
    ? {minIndexForVisible: 1, autoscrollToTopThreshold: 20}
    : {minIndexForVisible: 1};
};
