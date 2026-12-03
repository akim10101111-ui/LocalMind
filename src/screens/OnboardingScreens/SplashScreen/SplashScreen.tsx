import React from 'react';
import {View} from 'react-native';
import {useNavigation} from '@react-navigation/native';

import {ROUTES} from '../../../utils/navigationConstants';
import {SoRaLogo} from '../../../assets/icons';
import {createStyles} from './styles';

/** Branded SoRa launch screen before entering the first-run welcome flow. */
export const SplashScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const styles = createStyles();

  React.useEffect(() => {
    const task = setTimeout(() => {
      navigation.replace(ROUTES.ONBOARDING.STEP_1);
    }, 60);
    return () => clearTimeout(task);
  }, [navigation]);

  return (
    <View testID="onboarding-splash" style={styles.root}>
      <SoRaLogo width={112} height={112} accessibilityLabel="SoRa" accessibilityRole="image" />
    </View>
  );
};
