import React from 'react';
import {Text} from 'react-native';
import {fireEvent, render} from '@testing-library/react-native';

import {AppErrorBoundary} from '../AppErrorBoundary';

const BrokenScreen = (): React.JSX.Element => {
  throw new Error('controlled render failure');
};

describe('AppErrorBoundary', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders normal content without showing the fallback', () => {
    const {getByText, queryByText} = render(
      <AppErrorBoundary>
        <Text>The chat is ready</Text>
      </AppErrorBoundary>,
    );

    expect(getByText('The chat is ready')).toBeTruthy();
    expect(queryByText('This screen could not be opened')).toBeNull();
  });

  it('contains a render failure and shows a retry action', () => {
    const {getByText, getByRole} = render(
      <AppErrorBoundary language="en">
        <BrokenScreen />
      </AppErrorBoundary>,
    );

    expect(getByText('This screen could not be opened')).toBeTruthy();
    const retry = getByRole('button', {name: 'Try again'});
    expect(retry).toBeTruthy();
    fireEvent.press(retry);
    // A permanently broken child throws again; the boundary contains the
    // second failure rather than exposing it to the app root.
    expect(getByText('This screen could not be opened')).toBeTruthy();
  });

  it('shows Russian recovery copy when Russian is active', () => {
    const {getByText} = render(
      <AppErrorBoundary language="ru">
        <BrokenScreen />
      </AppErrorBoundary>,
    );

    expect(getByText('Не удалось открыть экран')).toBeTruthy();
    expect(getByText('Попробовать снова')).toBeTruthy();
  });
});
