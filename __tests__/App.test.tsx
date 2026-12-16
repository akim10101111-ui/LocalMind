/**
 * @format
 */

import {StatusBar} from 'react-native';
import React from 'react';
import App from '../App';
import {useTheme} from '../src/hooks/useTheme';
import {themeFixtures} from '../jest/fixtures/theme';
import {uiStore} from '../src/store';
jest.useFakeTimers(); // Mock all timers

// Note: import explicitly to use the types shipped with jest.
import {it} from '@jest/globals';

import {act, render} from '@testing-library/react-native';

// Hydration gate test plumbing — see __mocks__/external/mobx-persist-store.js.
// __setHydrated() flips the controllable mock; we restore the default
// (true) after each test so other suites are unaffected.

const {__setHydrated} = require('mobx-persist-store');

afterEach(() => {
  __setHydrated(true);
  uiStore.resetOnboarding();
});

it('renders correctly', () => {
  const result = render(<App />);
  expect(result).toBeDefined();
  // With _hydrated === true (default), no splash mounts — closes the
  // regression where the gate could be silently disabled and the splash
  // never renders even though PaperProvider does.
  expect(result.queryByTestId('hydration-splash')).toBeNull();
});

it('renders hydration splash while UIStore is not hydrated', () => {
  __setHydrated(false);
  const result = render(<App />);
  // The splash must mount, AND <PaperProvider> must NOT — i.e. nothing
  // below the gate is in the tree. The drawer header titles, only
  // present after PaperProvider + NavigationContainer mount, are the
  // proxy: they should be absent.
  expect(result.queryByTestId('hydration-splash')).not.toBeNull();
  expect(result.queryByText('Модели')).toBeNull();
  expect(result.queryByText('Настройки')).toBeNull();
  // The hold is neutral: it carries no branding text. Re-introducing the
  // old PocketPal/LLM Ventures labels would fail these assertions.
  expect(result.queryByText('LLM Ventures')).toBeNull();
  expect(result.queryByText('PocketPal')).toBeNull();
});

describe('navigation bar appearance', () => {
  const NativeNavigationBar =
    require('../src/specs/NativeNavigationBar').default;
  const {uiStore} = require('../src/store');

  beforeEach(() => {
    NativeNavigationBar.setNavigationBarDark.mockClear();
  });

  afterEach(() => {
    uiStore.colorScheme = 'light';
  });

  it('does not set the navigation bar before hydration', () => {
    __setHydrated(false);
    render(<App />);

    expect(NativeNavigationBar.setNavigationBarDark).not.toHaveBeenCalled();
  });

  it('sets the navigation bar from the hydrated app scheme', () => {
    uiStore.colorScheme = 'dark';
    __setHydrated(false);
    render(<App />);

    act(() => {
      __setHydrated(true);
    });

    expect(NativeNavigationBar.setNavigationBarDark).toHaveBeenCalledTimes(1);
    expect(NativeNavigationBar.setNavigationBarDark).toHaveBeenCalledWith(true);
  });

  it('follows a scheme change made after hydration', () => {
    uiStore.colorScheme = 'dark';
    render(<App />);

    act(() => {
      uiStore.setColorScheme('light');
    });

    expect(NativeNavigationBar.setNavigationBarDark).toHaveBeenLastCalledWith(
      false,
    );
  });
});

it('shows first-run onboarding after hydration and mounts the main app after consent', () => {
  // Pending hydration: splash mounts, nothing below.
  __setHydrated(false);
  const result = render(<App />);
  expect(result.queryByTestId('hydration-splash')).not.toBeNull();
  expect(result.queryByText('Модели')).toBeNull();

  // Hydration completes. A fresh install must show the welcome flow,
  // not expose the main drawer before the user accepts the legal notice.
  act(() => {
    __setHydrated(true);
  });

  expect(result.queryByTestId('hydration-splash')).toBeNull();
  expect(result.getAllByLabelText('Ondrix').length).toBeGreaterThan(0);
  expect(result.queryByText('Настройки')).toBeNull();

  // Completing the onboarding gate exposes the actual app navigation.
  act(() => {
    uiStore.completeOnboarding({topic: null, modelId: null});
  });

  expect(result.getAllByTestId('menu-button').length).toBeGreaterThan(0);
  expect(result.queryByTestId('hydration-splash')).toBeNull();
  expect(result.queryByText('Модели')).toBeNull();
});

describe('status bar', () => {
  afterEach(() => {
    (useTheme as jest.Mock).mockReturnValue(themeFixtures.lightTheme);
  });

  it('shows dark icons over the light theme', () => {
    const result = render(<App />);

    expect(result.UNSAFE_getByType(StatusBar).props).toMatchObject({
      barStyle: 'dark-content',
    });
  });

  it('shows light icons over the dark theme', () => {
    (useTheme as jest.Mock).mockReturnValue(themeFixtures.darkTheme);

    const result = render(<App />);

    expect(result.UNSAFE_getByType(StatusBar).props).toMatchObject({
      barStyle: 'light-content',
    });
  });
});

