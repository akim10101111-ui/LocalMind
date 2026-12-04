import {StyleSheet} from 'react-native';

import {Theme} from '../../utils/types';

export const createStyles = (theme: Theme) =>
  StyleSheet.create({
    menu: {
      shadowColor: '#000000',
      shadowOpacity: theme.dark ? 0.3 : 0.12,
      shadowRadius: 24,
      shadowOffset: {width: 0, height: 8},
      elevation: 10,
      borderRadius: 18,
      maxWidth: '90%',
    },
    menuWithSubmenu: {
      elevation: 0,
      shadowOpacity: 0,
    },
    content: {
      paddingVertical: 6,
      backgroundColor: theme.colors.menuBackground,
      borderRadius: 18,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.outlineVariant,
      // overflow: 'hidden', This removes shadow
      marginRight: 8,
    },
    contentWithSubmenu: {
      backgroundColor: theme.colors.menuBackground,
    },
    groupSeparator: {
      height: 6,
      flexShrink: 0,
      backgroundColor: 'transparent',
    },
    separator: {
      backgroundColor: theme.colors.menuSeparator,
    },
  });
