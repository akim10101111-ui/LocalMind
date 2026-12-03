import {StyleSheet} from 'react-native';

import {Theme} from '../../utils/types';

export const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      minHeight: 260,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 24,
      paddingBottom: 12,
    },
    greeting: {
      color: theme.colors.onBackground,
      fontSize: 27,
      lineHeight: 34,
      fontWeight: '600',
      letterSpacing: -0.65,
      textAlign: 'center',
      marginTop: 16,
    },
    subtitle: {
      color: theme.colors.onSurfaceVariant,
      fontSize: 14,
      lineHeight: 21,
      textAlign: 'center',
      maxWidth: 290,
      marginTop: 8,
    },
  });
