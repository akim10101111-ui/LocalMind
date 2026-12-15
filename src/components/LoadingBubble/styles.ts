import {StyleSheet} from 'react-native';

export const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 16,
    alignSelf: 'flex-start',
    marginVertical: 8,
    marginHorizontal: 12,
    minWidth: 42,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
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
    width: 4,
    borderRadius: 1,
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
    width: 3.5,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: '#FF8A3D',
  },
});
