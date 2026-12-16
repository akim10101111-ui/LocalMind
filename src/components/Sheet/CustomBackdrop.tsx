import {
  BottomSheetBackdrop,
  BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import React, {useMemo} from 'react';
import {useTheme} from 'react-native-paper';

export const CustomBackdrop = ({
  animatedIndex,
  animatedPosition,
  style,
}: BottomSheetBackdropProps) => {
  const theme = useTheme();

  const containerStyle = useMemo(
    () => [
      style,
      {
        backgroundColor: theme.colors.backdrop,
      },
    ],
    [style, theme.colors.backdrop],
  );

  return (
    <BottomSheetBackdrop
      animatedIndex={animatedIndex}
      animatedPosition={animatedPosition}
      disappearsOnIndex={-1}
      style={containerStyle}
    />
  );
};
