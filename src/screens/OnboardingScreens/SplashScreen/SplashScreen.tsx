import React, {useEffect, useRef} from 'react';
import {Animated, View} from 'react-native';
import {Text} from 'react-native-paper';
import {useNavigation} from '@react-navigation/native';

import {ROUTES} from '../../../utils/navigationConstants';
import {SoRaLogo} from '../../../assets/icons';
import {useTheme} from '../../../hooks';
import {createStyles} from './styles';

export const SplashScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const theme = useTheme();
  const styles = createStyles(theme);
  const entrance = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(entrance, {toValue: 1, duration: 360, useNativeDriver: true}).start();
    const task = setTimeout(() => {
      navigation.replace(ROUTES.ONBOARDING.STEP_1);
    }, 620);
    return () => clearTimeout(task);
  }, [navigation, entrance]);

  return (
    <View testID="onboarding-splash" style={styles.root}>
      <Animated.View style={[styles.brand, {opacity: entrance, transform: [{scale: entrance.interpolate({inputRange: [0, 1], outputRange: [0.9, 1]})}]}]}>
        <SoRaLogo width={88} height={88} accessibilityLabel="SoRa" accessibilityRole="image" />
        <Text style={styles.brandName}>SoRa</Text>
      </Animated.View>
    </View>
  );
};
