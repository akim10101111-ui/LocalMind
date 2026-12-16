import React from 'react';
import {Alert} from 'react-native';
import {act, fireEvent, render} from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {LegalConsentScreen} from '../LegalConsentScreen';

const mockFinish = jest.fn().mockResolvedValue(undefined);
const mockGoBack = jest.fn();

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    setItem: jest.fn().mockResolvedValue(undefined),
  },
}));

jest.mock('../../../hooks', () => ({
  useTheme: () => ({
    dark: false,
    colors: {
      background: '#FAF9F5',
      onBackground: '#141413',
      surface: '#FFFFFF',
      surfaceContainerLow: '#FAF9F5',
      primary: '#D97757',
      primaryContainer: '#F4E0D4',
      onSurface: '#141413',
      onSurfaceVariant: '#6E6B64',
      outlineVariant: '#E5E2D9',
    },
  }),
}));

jest.mock('../../../store', () => ({
  uiStore: {language: 'ru'},
}));

jest.mock('../../../components/LegalDocumentSheet/LegalDocumentSheet', () => {
  const ReactNative = require('react-native');
  return {
    LegalDocumentSheet: ({document, testIDPrefix}: any) =>
      document ? (
        <ReactNative.View>
          <ReactNative.Text testID={`${testIDPrefix}-${document}-visible`}>
            {document === 'privacy'
              ? 'Privacy document opened'
              : 'Rules document opened'}
          </ReactNative.Text>
        </ReactNative.View>
      ) : null,
  };
});

jest.mock('../../OnboardingScreens/components/OnboardingScaffold', () => {
  const ReactNative = require('react-native');
  return {
    OnboardingScaffold: ({content, bottomBar}: any) => (
      <ReactNative.View>
        {content}
        {bottomBar}
      </ReactNative.View>
    ),
  };
});

jest.mock('../../OnboardingScreens/components/OnboardingBottomBar', () => ({
  OnboardingBottomBar: ({
    primaryLabel,
    onPrimary,
    onBack,
    primaryDisabled,
  }: any) => {
    const ReactNative = require('react-native');
    return (
      <ReactNative.View>
        <ReactNative.Pressable
          testID="onboarding-primary"
          disabled={primaryDisabled}
          onPress={onPrimary}>
          <ReactNative.Text>{primaryLabel}</ReactNative.Text>
        </ReactNative.Pressable>
        <ReactNative.Pressable testID="onboarding-back" onPress={onBack} />
      </ReactNative.View>
    );
  },
}));

jest.mock('../../OnboardingScreens/useOnboardingHandlers', () => ({
  useOnboardingHandlers: () => ({
    finish: mockFinish,
    goBack: mockGoBack,
    isFinishing: false,
  }),
}));

jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => {
  const ReactNative = require('react-native');
  return () => <ReactNative.View />;
});

jest.spyOn(Alert, 'alert');

describe('Ondrix legal consent onboarding', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);
    mockFinish.mockResolvedValue(undefined);
  });

  it('explains local history and the cloud processing boundary', () => {
    const {getByText} = render(<LegalConsentScreen />);

    expect(getByText('Готовы начать?')).toBeTruthy();
    expect(getByText(/История хранится на устройстве/)).toBeTruthy();
    expect(getByText(/согласен\(на\) продолжить/)).toBeTruthy();
  });

  it('does not continue before explicit consent', () => {
    const {getByTestId} = render(<LegalConsentScreen />);

    fireEvent.press(getByTestId('onboarding-primary'));

    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    expect(mockFinish).not.toHaveBeenCalled();
  });

  it('opens the full privacy and rules documents from the onboarding links', () => {
    const {getByText, getByTestId} = render(<LegalConsentScreen />);

    fireEvent.press(getByText('Конфиденциальность'));
    expect(getByTestId('onboarding-privacy-visible')).toBeTruthy();

    fireEvent.press(getByText('Правила'));
    expect(getByTestId('onboarding-rules-visible')).toBeTruthy();
  });

  it('persists consent before completing onboarding', async () => {
    const {getByTestId} = render(<LegalConsentScreen />);

    fireEvent.press(getByTestId('onboarding-consent-checkbox'));
    expect(
      getByTestId('onboarding-consent-checkbox').props.accessibilityState.checked,
    ).toBe(true);

    await act(async () => {
      fireEvent.press(getByTestId('onboarding-primary'));
    });

    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      'ondrix.legalConsent.v1',
      expect.stringContaining('"accepted":true'),
    );
    expect(mockFinish).toHaveBeenCalledTimes(1);
  });

  it('keeps onboarding open when consent cannot be saved', async () => {
    (AsyncStorage.setItem as jest.Mock).mockRejectedValueOnce(
      new Error('storage unavailable'),
    );
    const {getByTestId} = render(<LegalConsentScreen />);

    fireEvent.press(getByTestId('onboarding-consent-checkbox'));
    await act(async () => {
      fireEvent.press(getByTestId('onboarding-primary'));
    });

    expect(mockFinish).not.toHaveBeenCalled();
    expect(Alert.alert).toHaveBeenCalledWith(
      'Не удалось сохранить согласие',
      'Попробуйте ещё раз.',
    );
  });

  it('allows returning to the first welcome screen', () => {
    const {getByTestId} = render(<LegalConsentScreen />);

    fireEvent.press(getByTestId('onboarding-back'));
    expect(mockGoBack).toHaveBeenCalledTimes(1);
  });
});
