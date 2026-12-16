import React from 'react';
import {StyleSheet, View} from 'react-native';
import {BottomSheetBackgroundProps} from '@gorhom/bottom-sheet';
import {useTheme} from '../../hooks';

export const SheetBackground = ({style}: BottomSheetBackgroundProps) => {
  const theme = useTheme();

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Bottom Sheet"
      style={[
        styles.background,
        {backgroundColor: theme.colors.background},
        style,
      ]}
    />
  );
};

const styles = StyleSheet.create({
  background: {
    borderRadius: 28,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
});
