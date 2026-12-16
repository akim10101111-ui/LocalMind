import React, {useState} from 'react';
import {Easing, View} from 'react-native';
import {
  CardStyleInterpolators,
  createStackNavigator,
} from '@react-navigation/stack';

import {motion} from '../../theme/tokens';
import {ROUTES} from '../../utils/navigationConstants';
import {LegalConsentScreen} from '../LegalConsentScreen/LegalConsentScreen';
import {Onboarding1Screen} from './Onboarding1Screen';
import {
  OnboardingTopChrome,
  chromeStepFromRouteName,
  type OnboardingChromeStep,
} from './components/OnboardingTopChrome';

const Stack = createStackNavigator();

/** First-run welcome and required legal-consent steps. */
export const OnboardingStack: React.FC = () => {
  const [chromeStep, setChromeStep] = useState<OnboardingChromeStep>(1);

  return (
    <View style={{flex: 1}}>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          gestureEnabled: false,
          cardStyleInterpolator: CardStyleInterpolators.forHorizontalIOS,
          transitionSpec: {
            open: {
              animation: 'timing',
              config: {
                duration: motion.navigation.open,
                easing: Easing.out(Easing.cubic),
              },
            },
            close: {
              animation: 'timing',
              config: {
                duration: motion.navigation.close,
                easing: Easing.in(Easing.cubic),
              },
            },
          },
        }}
        initialRouteName={ROUTES.ONBOARDING.STEP_1}
        screenListeners={{
          state: event => {
            const state = event.data?.state as
              | {index?: number; routes?: {name?: string}[]}
              | undefined;
            const active =
              state?.routes && typeof state.index === 'number'
                ? state.routes[state.index]?.name
                : undefined;
            setChromeStep(
              chromeStepFromRouteName(active, ROUTES.ONBOARDING),
            );
          },
        }}>
        <Stack.Screen
          name={ROUTES.ONBOARDING.STEP_1}
          component={Onboarding1Screen}
        />
        <Stack.Screen
          name={ROUTES.ONBOARDING.LEGAL_CONSENT}
          component={LegalConsentScreen}
        />
      </Stack.Navigator>
      <OnboardingTopChrome step={chromeStep} />
    </View>
  );
};
