import {StyleSheet} from 'react-native';

import {Theme} from '../../utils/types';

export const styles = ({theme}: {theme: Theme}) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 36,
      paddingHorizontal: 4,
      paddingBottom: 10,
      gap: 8,
    },
    copyButton: {
      minWidth: 36,
      minHeight: 36,
      marginVertical: -8,
      paddingHorizontal: 9,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.surfaceVariant,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    copyLeading: {
      marginStart: 0,
    },
    textGroup: {
      flexShrink: 1,
      flexDirection: 'row',
      flexWrap: 'wrap',
      columnGap: 5,
    },
    timing: {
      color: theme.colors.textSecondary,
      fontSize: 10,
    },
    interruptedStatus: {
      color: theme.colors.error,
      fontSize: 10,
    },
  });
