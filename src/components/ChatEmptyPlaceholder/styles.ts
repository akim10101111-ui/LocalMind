import {StyleSheet} from 'react-native';
import {Theme} from '../../utils/types';

export const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      minHeight: 260,
      width: '100%',
      maxWidth: 520,
      alignSelf: 'center',
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 18,
      paddingBottom: 8,
    },
    brandLine: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      marginBottom: 12,
    },
    brandMark: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surfaceVariant,
    },
    brandText: {
      color: theme.colors.onSurfaceVariant,
      fontSize: 14,
      fontWeight: '600',
      letterSpacing: 0.15,
    },
    greeting: {
      color: theme.colors.onBackground,
      fontSize: 27,
      lineHeight: 34,
      fontWeight: '700',
      letterSpacing: -0.75,
      textAlign: 'center',
    },
    subtitle: {
      color: theme.colors.onSurfaceVariant,
      fontSize: 14,
      lineHeight: 21,
      textAlign: 'center',
      maxWidth: 320,
      marginTop: 9,
    },
    quickActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 2,
      paddingVertical: 2,
      marginTop: 22,
    },
    actionChip: {
      minHeight: 36,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 12,
      borderRadius: 18,
      backgroundColor: theme.colors.surfaceVariant,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.outlineVariant,
    },
    actionChipPressed: {
      opacity: 0.76,
      backgroundColor: theme.colors.primaryContainer,
    },
    actionChipText: {
      color: theme.colors.onSurface,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '600',
    },
  });
