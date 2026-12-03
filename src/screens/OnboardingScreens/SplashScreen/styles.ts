import {StyleSheet} from 'react-native';
import type {Theme} from '../../../utils/types';

export const createStyles = (theme: Theme) =>
  StyleSheet.create({
    root: {flex: 1, backgroundColor: theme.colors.background, alignItems: 'center', justifyContent: 'center'},
    brand: {alignItems: 'center', justifyContent: 'center', gap: 16},
    brandName: {color: theme.colors.onBackground, fontSize: 25, lineHeight: 32, fontWeight: '700', letterSpacing: -0.6},
  });
