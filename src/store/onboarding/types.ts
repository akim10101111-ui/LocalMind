/**
 * Active Ondrix onboarding state: the welcome screen and legal-consent screen.
 */
export type OnboardingStep = 1 | 2;

export interface OnboardingState {
  currentStep: OnboardingStep;
}

export const INITIAL_ONBOARDING_STATE: OnboardingState = {
  currentStep: 1,
};
