import type {BottomSheetModalProps} from '@gorhom/bottom-sheet';

const FULL_HEIGHT_TOP_GAP = 16;
const MIN_SNAP_HEIGHT = 1;

export const fullHeightSnapPoint = (
  containerHeight: number,
  insetsTop: number,
) => Math.max(
    MIN_SNAP_HEIGHT,
    containerHeight - insetsTop - FULL_HEIGHT_TOP_GAP,
  );

export const resolveSnapPoints = (
  snapPoints: BottomSheetModalProps['snapPoints'],
  containerHeight: number,
  insetsTop: number,
): BottomSheetModalProps['snapPoints'] => {
  if (!Array.isArray(snapPoints)) {
    return snapPoints;
  }
  const maxHeight = fullHeightSnapPoint(containerHeight, insetsTop);
  return snapPoints.map(point => {
    if (typeof point !== 'string' || !point.endsWith('%')) {
      return point;
    }
    const percentage = Number(point.slice(0, -1));
    if (!Number.isFinite(percentage)) {
      return maxHeight;
    }
    return Math.max(
      MIN_SNAP_HEIGHT,
      Math.min((percentage * containerHeight) / 100, maxHeight),
    );
  });
};
