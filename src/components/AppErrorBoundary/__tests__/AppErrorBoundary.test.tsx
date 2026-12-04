import React from 'react';
import {Text} from 'react-native';
import {fireEvent, render} from '@testing-library/react-native';

import {AppErrorBoundary} from '../AppErrorBoundary';

let shouldThrow = true;
const RecoverableScreen = (): React.JSX.Element => {
  if (shouldThrow) {
    shouldThrow = false;
    throw new Error('controlled render failure');
  }
  return <Text>Recovered</Text>;
};

const BrokenScreen = (): React.JSX.Element => {
  throw new Error('controlled render failure');
};

describe('AppErrorBoundary', () => {
  beforeEach(() => {
    shouldThrow = true;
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

  it('contains a render failure and retries the screen', () => {
    const {getByText, getByRole} = render(
      <AppErrorBoundary language="en">
        <RecoverableScreen />
      </AppErrorBoundary>,
    );

    expect(getByText('This screen could not be opened')).toBeTruthy();
    fireEvent.press(getByRole('button', {name: 'Try again'}));
    expect(getByText('Recovered')).toBeTruthy();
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
