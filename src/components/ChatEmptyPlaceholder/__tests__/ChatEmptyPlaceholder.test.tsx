import React from 'react';
import {render, fireEvent} from '@testing-library/react-native';
import {ChatEmptyPlaceholder} from '../ChatEmptyPlaceholder';

jest.mock('../../../hooks', () => ({
  useTheme: () => ({
    colors: {
      primary: '#6658F5',
      primaryContainer: '#EFEDFF',
      onBackground: '#20202A',
      onSurface: '#20202A',
      onSurfaceVariant: '#747483',
      surface: '#FFFFFF',
      surfaceVariant: '#F5F5FA',
      outlineVariant: '#ECECF2',
    },
  }),
}));

jest.mock('../../../store', () => ({
  uiStore: {language: 'ru'},
}));

jest.mock('../../../assets/icons', () => ({
  OndrixLogo: 'OndrixLogo',
}));

describe('ChatEmptyPlaceholder', () => {
  it('renders the Qwen-inspired Ondrix welcome and working prompt shortcuts', () => {
    const onPromptShortcut = jest.fn();
    const {getByText, getByTestId} = render(
      <ChatEmptyPlaceholder bottomComponentHeight={0} onPromptShortcut={onPromptShortcut} />,
    );
    expect(getByText('Спроси Ondrix о чём угодно')).toBeTruthy();
    expect(getByText('Идеи, исследования, документы и задачи — начни с одного сообщения.')).toBeTruthy();
    fireEvent.press(getByTestId('empty-prompt-deep-research'));
    expect(onPromptShortcut).toHaveBeenCalledWith('Проведи глубокое исследование по теме: ');
  });

  it('keeps the existing empty-state identity and respects the input safe gap', () => {
    const {getByTestId} = render(<ChatEmptyPlaceholder bottomComponentHeight={120} />);
    expect(getByTestId('sora-empty-state')).toBeTruthy();
    expect(getByTestId('sora-empty-state').props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({marginBottom: 48})]),
    );
  });
});
