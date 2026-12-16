import {StyleSheet} from 'react-native';

import {Theme} from '../../utils/types';

export const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingTop: 6,
    // Extra paddingBottom keeps the dot-row from sitting flush against
    // the chat input — when the keyboard is closed, the FlatList's
    // header spacer collapses to height: 0 and the indicator is
    // otherwise the very last visible row above the input.
    paddingBottom: 16,
    paddingHorizontal: 12,
    gap: 4,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  thinkingMark: {
    width: 30,
    height: 27,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logoBars: {
    height: 17,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  logoBar: {
    width: 5,
    borderRadius: 2.5,
  },
  logoBarShort: {
    height: 11,
  },
  logoBarTall: {
    height: 17,
  },
  logoDotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  logoDot: {
    width: 4.2,
    height: 4.2,
    borderRadius: 2.1,
    backgroundColor: '#FF6A00',
  },
});

export const createCountStyle = (theme: Theme) =>
  StyleSheet.create({
    count: {
      marginLeft: 4,
      fontSize: 11,
      color: theme.colors.onSurfaceVariant,
      opacity: 0.75,
    },
  });
