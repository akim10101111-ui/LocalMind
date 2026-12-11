import {UIStore, uiStore} from '../UIStore';
import {l10n, supportedLanguages} from '../../locales';

jest.mock('react-native/Libraries/Utilities/Appearance', () => ({
  getColorScheme: jest.fn(() => 'light'),
}));

describe('UIStore', () => {
  beforeEach(() => {
    uiStore.setColorScheme('light');
    uiStore.setAutoNavigateToChat(true);
    uiStore.setDisplayMemUsage(false);
    uiStore.setValue('modelsScreen', 'filters', []);
    uiStore.setLanguage('ru');
  });

  it('should initialize with default values', () => {
    expect(uiStore.pageStates).toEqual({
      modelsScreen: {
        filters: [],
        expandedGroups: {
          [UIStore.GROUP_KEYS.READY_TO_USE]: true,
        },
      },
    });
    expect(uiStore.autoNavigatetoChat).toBe(true);
    expect(uiStore.colorScheme).toBe('light');
    expect(uiStore.displayMemUsage).toBe(false);
  });

  it('should set color scheme', () => {
    uiStore.setColorScheme('dark');
    expect(uiStore.colorScheme).toBe('dark');
  });

  it('should set auto navigate to chat', () => {
    uiStore.setAutoNavigateToChat(false);
    expect(uiStore.autoNavigatetoChat).toBe(false);
  });

  it('should set display memory usage', () => {
    uiStore.setDisplayMemUsage(true);
    expect(uiStore.displayMemUsage).toBe(true);
  });

  it('should set page state value correctly', () => {
    uiStore.setValue('modelsScreen', 'filters', ['ungrouped']);
    expect(uiStore.pageStates.modelsScreen.filters).toEqual(['ungrouped']);
  });

  it('should handle invalid page in setValue', () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
    // @ts-ignore - Testing invalid input
    uiStore.setValue('invalidPage', 'someKey', 'someValue');
    expect(consoleSpy).toHaveBeenCalledWith(
      "Page 'invalidPage' does not exist in pageStates",
    );
    consoleSpy.mockRestore();
  });

  describe('language', () => {
    it('should default to ru', () => {
      expect(uiStore.language).toBe('ru');
    });

    it('should set language correctly', () => {
      uiStore.setLanguage('ja');
      expect(uiStore.language).toBe('ja');
    });

    it('should fall back to ru for unknown language', () => {
      // Simulate a persisted language value that is no longer supported
      // @ts-ignore - Testing invalid input
      uiStore._language = 'xx';
      expect(uiStore.language).toBe('ru');
    });

    it('should return correct l10n translations for selected language', () => {
      uiStore.setLanguage('ja');
      expect(uiStore.l10n).toBe(l10n.ja);
    });

    it('should return en translations when language is en', () => {
      uiStore.setLanguage('en');
      expect(uiStore.l10n).toBe(l10n.en);
    });

    it('should return ru translations when language is unknown (fallback)', () => {
      // @ts-ignore - Testing invalid input
      uiStore._language = 'xx';
      expect(uiStore.l10n).toBe(l10n.ru);
    });

    it('supportedLanguages getter returns from locales registry', () => {
      expect(uiStore.supportedLanguages).toBe(supportedLanguages);
    });
  });

  describe('onboarding', () => {
    beforeEach(() => {
      uiStore.resetOnboarding();
    });

    it('defaults to the first welcome screen on a fresh install', () => {
      expect(uiStore.hasCompletedOnboarding).toBe(false);
      expect(uiStore.onboardingState).toEqual({currentStep: 1});
    });

    it('tracks only the two active onboarding steps', () => {
      uiStore.setOnboardingStep(2);
      expect(uiStore.onboardingState.currentStep).toBe(2);
    });

    it('completes onboarding and resets the current step', () => {
      uiStore.setOnboardingStep(2);
      uiStore.completeOnboarding();

      expect(uiStore.hasCompletedOnboarding).toBe(true);
      expect(uiStore.onboardingState).toEqual({currentStep: 1});
    });

    it('resetOnboarding returns to the first-run state', () => {
      uiStore.completeOnboarding();
      uiStore.resetOnboarding();

      expect(uiStore.hasCompletedOnboarding).toBe(false);
      expect(uiStore.onboardingState).toEqual({currentStep: 1});
    });

    it('replayOnboarding re-enters the two-step welcome flow', () => {
      uiStore.completeOnboarding();
      uiStore.replayOnboarding();

      expect(uiStore.hasCompletedOnboarding).toBe(false);
      expect(uiStore.onboardingState).toEqual({currentStep: 1});
    });
  });
});
