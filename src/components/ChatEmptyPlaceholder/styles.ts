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
      width: '100%',
      maxWidth: 420,
      alignSelf: 'center',
    },
    greeting: {
      color: theme.colors.onBackground,
      fontSize: 28,
      lineHeight: 36,
      fontWeight: '600',
      letterSpacing: -0.65,
      textAlign: 'center',
      marginTop: 18,
    },
    subtitle: {
      color: theme.colors.onSurfaceVariant,
      fontSize: 14,
      lineHeight: 22,
      textAlign: 'center',
      maxWidth: 310,
      marginTop: 10,
    },
  });
