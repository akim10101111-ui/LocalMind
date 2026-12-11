import React from 'react';
import {View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {observer} from 'mobx-react';

import {Stepper} from '../../../../components/ui';
import {createStyles} from './styles';

export type OnboardingChromeStep = 1 | 2 | null;

/**
 * Persistent onboarding top chrome — stepper only — rendered
 * once at the OnboardingStack level, overlaid above the navigator. Driven
 * by the active route name (mapped to a step) so the chrome stays put
 * while the screen body slides in/out underneath.
 *
 * Per-step contract:
 *   - unknown → hidden
 *   - 1..2    → welcome and legal-consent steps
 */
export const OnboardingTopChrome: React.FC<{step: OnboardingChromeStep}> =
  observer(({step}) => {
    const insets = useSafeAreaInsets();
    const styles = createStyles(insets.top);

    if (step === null) {
      return null;
    }

    const showStepper = step === 1 || step === 2;

    return (
      <View pointerEvents="box-none" style={styles.root}>
        <View pointerEvents="box-none" style={styles.band}>
          {showStepper ? (
            <View pointerEvents="none" style={styles.stepperSlot}>
              <Stepper
                total={2}
                current={step as number}
                style={styles.stepperOverride}
              />
            </View>
          ) : null}
        </View>
      </View>
    );
  });

/** Map a React Navigation route name to a chrome step. */
export const chromeStepFromRouteName = (
  name: string | undefined,
  routes: {
    STEP_1: string;
    LEGAL_CONSENT: string;
  },
): OnboardingChromeStep => {
  switch (name) {
    case routes.STEP_1:
      return 1;
    case routes.LEGAL_CONSENT:
      return 2;
    default:
      return null;
  }
};
