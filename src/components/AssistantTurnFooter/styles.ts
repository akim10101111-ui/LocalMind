import {StyleSheet} from 'react-native';

import {Theme} from '../../utils/types';

export const styles = ({theme}: {theme: Theme}) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 44,
      paddingHorizontal: 0,
      paddingBottom: 10,
      gap: 8,
    },
    copyButton: {
      width: 44,
      height: 44,
      minWidth: 44,
      minHeight: 44,
      marginVertical: 0,
      paddingHorizontal: 0,
      borderRadius: 14,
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
      // Keep timings at their natural width so the overflow menu follows the
      // footer content instead of being pushed to the far edge of the screen.
      flexGrow: 0,
      flexShrink: 1,
      flexBasis: 'auto',
      minWidth: 0,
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
