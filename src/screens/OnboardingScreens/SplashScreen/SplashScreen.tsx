import React, {useContext} from 'react';
import {Text, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';

import {L10nContext} from '../../../utils';
import {ROUTES} from '../../../utils/navigationConstants';
import {createStyles} from './styles';
import {SoRaLogo} from '../../../assets/icons';

const SPLASH_MIN_DWELL_MS = 1200;

/** Minimal SoRa brand intro shown before the first-run welcome flow. */
export const SplashScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const styles = createStyles();
  const l10n = useContext(L10nContext);

  React.useEffect(() => {
    const t = setTimeout(() => {
      navigation.replace(ROUTES.ONBOARDING.STEP_1);
    }, SPLASH_MIN_DWELL_MS);
    return () => clearTimeout(t);
  }, [navigation]);

  return (
    <View testID="onboarding-splash" style={styles.root}>
      <View style={styles.markGlow}>
        <SoRaLogo
          width={116}
          height={116}
          accessibilityLabel={l10n.onboarding.splash.brand}
          accessibilityRole="image"
        />
      </View>
      <Text accessibilityRole="header" style={styles.brandName}>SoRa</Text>
    </View>
  );
};
