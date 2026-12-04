import {I18nManager, StyleSheet} from 'react-native';

import type {Theme} from '../../../../utils/types';

export const createStyles = (theme: Theme) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: theme.colors.surface,
    },
    bodyScroll: {
      flex: 1,
    },
    body: {
      flexGrow: 1,
      paddingHorizontal: theme.spacing.ml,
      paddingVertical: theme.spacing.m,
      position: 'relative',
      width: '100%',
      maxWidth: 600,
      alignSelf: 'center',
    },
    bodyCentered: {
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.xl,
    },
    bodyTop: {
      alignItems: 'center',
      paddingTop: theme.spacing.xxl,
      gap: theme.spacing.ml,
    },
    topLeftSlot: {
      position: 'absolute',
      top: 16,
      ...(I18nManager.isRTL ? {right: 16} : {left: 16}),
      zIndex: 2,
    },
    bottom: {
      paddingHorizontal: 0,
    },
  });
