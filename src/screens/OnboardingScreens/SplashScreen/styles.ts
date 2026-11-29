import {StyleSheet} from 'react-native';

export const createStyles = () =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: '#08090B',
      alignItems: 'center',
      justifyContent: 'center',
    },
    markGlow: {
      width: 156,
      height: 156,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 78,
      backgroundColor: 'rgba(255, 118, 0, 0.045)',
      shadowColor: '#FF7600',
      shadowOffset: {width: 0, height: 0},
      shadowOpacity: 0.42,
      shadowRadius: 34,
      elevation: 18,
    },
    brandName: {
      marginTop: 22,
      color: '#F6F2ED',
      fontSize: 38,
      lineHeight: 46,
      fontFamily: 'serif',
      fontWeight: '500',
      letterSpacing: 2.4,
    },
  });
