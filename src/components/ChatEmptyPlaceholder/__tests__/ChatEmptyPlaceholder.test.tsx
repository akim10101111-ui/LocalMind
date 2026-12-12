import React from 'react';
import {render} from '@testing-library/react-native';
import {ChatEmptyPlaceholder} from '../ChatEmptyPlaceholder';

jest.mock('../../../hooks', () => ({
  useTheme: () => ({
    colors: {
      onBackground: '#FFFFFF',
      onSurfaceVariant: '#AAAAAA',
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
  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows a Russian morning greeting using the device local time', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 0, 10, 8, 0, 0));
    const {getByText} = render(
      <ChatEmptyPlaceholder bottomComponentHeight={0} />,
    );
    expect(getByText('Доброе утро')).toBeTruthy();
    expect(getByText('Начните с вопроса, идеи или файла — я помогу разобраться и довести дело до результата.')).toBeTruthy();
  });

  it('shows an afternoon greeting', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 0, 10, 14, 0, 0));
    const {getByText} = render(
      <ChatEmptyPlaceholder bottomComponentHeight={0} />,
    );
    expect(getByText('Добрый день')).toBeTruthy();
  });

  it('shows an evening greeting', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 0, 10, 20, 0, 0));
    const {getByText} = render(
      <ChatEmptyPlaceholder bottomComponentHeight={0} />,
    );
    expect(getByText('Добрый вечер')).toBeTruthy();
  });

  it('shows a night greeting', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 0, 10, 2, 0, 0));
    const {getByText} = render(
      <ChatEmptyPlaceholder bottomComponentHeight={0} />,
    );
    expect(getByText('Доброй ночи')).toBeTruthy();
  });
});
