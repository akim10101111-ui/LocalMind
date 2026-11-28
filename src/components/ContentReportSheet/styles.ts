import {StyleSheet} from 'react-native';
import {Theme} from '../../utils/types';

export const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      paddingHorizontal: 16,
      paddingTop: 8,
    },
    section: {
      marginBottom: 20,
    },
    label: {
      marginBottom: 8,
      color: theme.colors.onSurface,
    },
    infoNote: {
      color: theme.colors.onSurfaceVariant,
      lineHeight: 20,
      backgroundColor: theme.colors.surfaceVariant,
      padding: 12,
      borderRadius: 12,
    },
    reportedContent: {
      maxHeight: 180,
      overflow: 'hidden',
      backgroundColor: theme.colors.surfaceVariant,
      borderRadius: 12,
      borderLeftWidth: 3,
      borderLeftColor: theme.colors.primary,
      padding: 12,
    },
    reportedContentText: {
      color: theme.colors.onSurface,
      lineHeight: 21,
    },
    categoryButton: {
      justifyContent: 'flex-start',
    },
    categoryButtonContent: {
      justifyContent: 'space-between',
      flexDirection: 'row-reverse',
    },
    textInput: {
      backgroundColor: theme.colors.surface,
    },
    button: {},
    actionsContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      width: '100%',
      paddingHorizontal: 16,
    },
  });
