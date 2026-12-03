import React from 'react';
import {fireEvent, render} from '@testing-library/react-native';

import {ModelSetupScreen} from '../ModelSetupScreen';

const mockFinish = jest.fn();
const mockGoBack = jest.fn();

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

jest.mock('../../../assets/icons', () => {
  const ReactNative = require('react-native');
  return {
    SoRaLogo: () => <ReactNative.View testID="sora-logo" />,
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
  OnboardingBottomBar: ({primaryLabel, onPrimary, onBack}: any) => {
    const ReactNative = require('react-native');
    return (
      <ReactNative.View>
        <ReactNative.Pressable testID="onboarding-primary" onPress={onPrimary}>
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
  }),
}));

jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => {
  const ReactNative = require('react-native');
  return () => <ReactNative.View />;
});

describe('ModelSetupScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('explains the real SoRa features and the cloud privacy boundary', () => {
    const {getByText, getByTestId} = render(<ModelSetupScreen />);

    expect(getByTestId('sora-logo')).toBeTruthy();
    expect(getByText('Всё нужное — в одном диалоге')).toBeTruthy();
    expect(getByText('Помогает думать и создавать')).toBeTruthy();
    expect(getByText('Голос уже включён')).toBeTruthy();
    expect(getByText('Работает с вашими файлами')).toBeTruthy();
    expect(
      getByText(/текст запроса и выбранные вложения отправляются на сервер SoRa/),
    ).toBeTruthy();
  });

  it('finishes onboarding from the primary action', () => {
    const {getByTestId} = render(<ModelSetupScreen />);
    fireEvent.press(getByTestId('onboarding-primary'));
    expect(mockFinish).toHaveBeenCalledTimes(1);
  });

  it('allows returning to the first welcome screen', () => {
    const {getByTestId} = render(<ModelSetupScreen />);
    fireEvent.press(getByTestId('onboarding-back'));
    expect(mockGoBack).toHaveBeenCalledTimes(1);
  });
});
