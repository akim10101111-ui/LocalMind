import React from 'react';
import {Platform} from 'react-native';
import {runInAction} from 'mobx';

import {fireEvent, render} from '../../../../jest/test-utils';
import {L10nContext} from '../../../utils';
import {l10n} from '../../../locales';
import {asrStore, modelStore} from '../../../store';
import {lightTheme} from '../../../utils/theme';
import {MicButton} from '../MicButton';

const originalPlatform = Platform.OS;

const renderMic = (onStart = jest.fn()) =>
  render(
    <L10nContext.Provider value={l10n.en}>
      <MicButton onStart={onStart} />
    </L10nContext.Provider>,
  );

describe('MicButton', () => {
  beforeAll(() => {
    Object.defineProperty(Platform, 'OS', {configurable: true, value: 'android'});
  });

  afterAll(() => {
    Object.defineProperty(Platform, 'OS', {configurable: true, value: originalPlatform});
  });

  beforeEach(() => {
    jest.clearAllMocks();
    runInAction(() => {
      modelStore.deviceTier = 'high';
      asrStore.userASROverride = null;
      asrStore.selectedTier = 'small';
      asrStore.downloadStates.small = 'ready';
      asrStore.downloadStates.base = 'not_installed';
      asrStore.captureState = 'idle';
    });
  });

  it('renders nothing when voice input is unavailable', () => {
    runInAction(() => {
      modelStore.deviceTier = 'low';
      asrStore.userASROverride = false;
    });
    const {queryByTestId} = renderMic();
    expect(queryByTestId('mic-button')).toBeNull();
    expect(queryByTestId('mic-button-installing')).toBeNull();
    expect(queryByTestId('mic-button-setup')).toBeNull();
  });

  it('shows an inline ready indicator while the bundled Android model is being installed', () => {
    const onStart = jest.fn();
    runInAction(() => {
      asrStore.selectedTier = 'base';
      asrStore.downloadStates.base = 'downloading';
    });
    const {getByTestId, queryByTestId} = renderMic(onStart);
    const installing = getByTestId('mic-button-installing');
    expect(installing.props.accessibilityLabel).toBe(
      l10n.en.voiceInput.modelInstallingLabel,
    );
    expect(installing.props.accessibilityState).toEqual({disabled: true});
    expect(queryByTestId('mic-setup-sheet')).toBeNull();
    fireEvent.press(installing);
    expect(onStart).not.toHaveBeenCalled();
  });

  it('starts a capture as soon as the bundled model is ready', () => {
    const onStart = jest.fn();
    runInAction(() => {
      asrStore.selectedTier = 'base';
      asrStore.downloadStates.base = 'ready';
    });
    const {getByTestId, queryByTestId} = renderMic(onStart);
    expect(queryByTestId('mic-button-installing')).toBeNull();
    fireEvent.press(getByTestId('mic-button'));
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it('starts capture on tap when the selected tier is ready', () => {
    const onStart = jest.fn();
    const {getByTestId} = renderMic(onStart);
    fireEvent.press(getByTestId('mic-button'));
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it('colours the icon through the current theme', () => {
    const {getByTestId} = renderMic();
    const icon = getByTestId('mic-button').findAll(
      node => node.props.color !== undefined,
    )[0];
    expect(icon.props.color).toBe(lightTheme.colors.onSurfaceVariant);
  });

  it('is disabled while the microphone permission prompt is open', () => {
    runInAction(() => {
      asrStore.captureState = 'requesting_perm';
    });
    const onStart = jest.fn();
    const {getByTestId} = renderMic(onStart);
    fireEvent.press(getByTestId('mic-button'));
    expect(onStart).not.toHaveBeenCalled();
  });
});
