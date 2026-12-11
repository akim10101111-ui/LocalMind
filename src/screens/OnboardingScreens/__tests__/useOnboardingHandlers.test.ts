import {renderHook, act} from '@testing-library/react-hooks';

import {uiStore} from '../../../store';
import {ROUTES} from '../../../utils/navigationConstants';
import {useOnboardingHandlers} from '../useOnboardingHandlers';

const mockNavigate = jest.fn();
const mockGoBack = jest.fn();
const mockCanGoBack = jest.fn(() => true);

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    navigate: mockNavigate,
    goBack: mockGoBack,
    canGoBack: mockCanGoBack,
  }),
}));

describe('useOnboardingHandlers for Ondrix cloud onboarding', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    uiStore.hasCompletedOnboarding = false;
    uiStore.onboardingState = {
      currentStep: 1,
      selectedTopic: null,
      selectedModelId: null,
    };
    (uiStore.completeOnboarding as jest.Mock) = jest.fn();
    (uiStore.setOnboardingStep as jest.Mock) = jest.fn();
  });

  it('marks the active step on mount', () => {
    renderHook(() => useOnboardingHandlers(1));
    expect(uiStore.setOnboardingStep).toHaveBeenCalledWith(1);
  });

  it('routes the first onboarding step to the legal consent screen', () => {
    const {result} = renderHook(() => useOnboardingHandlers(1));
    act(() => result.current.next());
    expect(mockNavigate).toHaveBeenCalledWith(ROUTES.ONBOARDING.LEGAL_CONSENT);
  });

  it('supports back navigation when a previous screen exists', () => {
    const {result} = renderHook(() => useOnboardingHandlers(1));
    act(() => result.current.goBack());
    expect(mockGoBack).toHaveBeenCalledTimes(1);
  });

  it('finish completes onboarding without selecting or downloading a local model', async () => {
    uiStore.onboardingState.selectedModelId = 'legacy-local-model';
    const {result} = renderHook(() => useOnboardingHandlers(1));
    await act(async () => {
      await result.current.finish();
    });
    expect(uiStore.completeOnboarding).toHaveBeenCalledWith({
      topic: null,
      modelId: null,
    });
    expect(result.current.isFinishing).toBe(false);
  });
});
