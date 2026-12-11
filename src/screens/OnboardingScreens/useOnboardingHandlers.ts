import {useCallback, useContext, useEffect, useRef, useState} from 'react';
import {useNavigation} from '@react-navigation/native';

import {uiStore} from '../../store';
import {L10nContext} from '../../utils';
import {ROUTES} from '../../utils/navigationConstants';
import type {OnboardingStep} from '../../store/onboarding/types';

/** Navigation and completion handlers for Ondrix's two-step welcome flow. */
export const useOnboardingHandlers = (step: OnboardingStep) => {
  const navigation = useNavigation<any>();
  const l10n = useContext(L10nContext);
  const finishingRef = useRef(false);
  const [isFinishing, setIsFinishing] = useState(false);

  useEffect(() => {
    uiStore.setOnboardingStep(step);
  }, [step]);

  const goBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation]);

  const goTo = useCallback(
    (name: string) => navigation.navigate(name),
    [navigation],
  );

  const next = useCallback(() => {
    if (step === 1) {
      goTo(ROUTES.ONBOARDING.LEGAL_CONSENT);
    }
  }, [step, goTo]);

  const finish = useCallback(async () => {
    if (finishingRef.current) {
      return;
    }
    finishingRef.current = true;
    setIsFinishing(true);
    try {
      uiStore.completeOnboarding({
        topic: null,
        modelId: null,
      });
    } finally {
      finishingRef.current = false;
      setIsFinishing(false);
    }
  }, []);

  return {l10n, next, goBack, finish, isFinishing};
};
