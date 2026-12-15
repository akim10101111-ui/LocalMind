import {StyleSheet} from 'react-native';

export const styles = StyleSheet.create({
  container: {
    flexShrink: 1,
    justifyContent: 'center',
    minHeight: 42,
  },
  titleRow: {
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    flexShrink: 1,
    fontFamily: 'serif',
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '400',
    letterSpacing: 0,
  },
  subtitle: {
    fontSize: 11,
    lineHeight: 15,
    opacity: 0.68,
    letterSpacing: 0.1,
  },
});
