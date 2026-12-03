import React from 'react';
import {Platform} from 'react-native';
import {runInAction} from 'mobx';

import {fireEvent, render, waitFor} from '../../../../jest/test-utils';
import {L10nContext} from '../../../utils';
import {l10n} from '../../../locales';
import {asrStore, modelStore} from '../../../store';
import {MicButton} from '../MicButton';
import {whisperAsrEngine} from '../../../services/asr';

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

  it('keeps the microphone visible while the bundled model is being prepared', () => {
    runInAction(() => {
      asrStore.selectedTier = 'base';
      asrStore.downloadStates.base = 'not_installed';
    });
    const {getByTestId, queryByTestId} = renderMic();
    expect(getByTestId('mic-button')).toBeTruthy();
    expect(queryByTestId('mic-button-installing')).toBeNull();
    expect(queryByTestId('mic-setup-sheet')).toBeNull();
  });

  it('installs the bundled model on tap without opening a download sheet', async () => {
    const onStart = jest.fn();
    jest.spyOn(whisperAsrEngine, 'isInstalled').mockResolvedValue(true);
    runInAction(() => {
      asrStore.selectedTier = 'base';
      asrStore.downloadStates.base = 'not_installed';
    });
    const {getByTestId, queryByTestId} = renderMic(onStart);
    fireEvent.press(getByTestId('mic-button'));
    await waitFor(() => expect(onStart).toHaveBeenCalledTimes(1));
    expect(queryByTestId('mic-setup-sheet')).toBeNull();
  });

  it('does not hide voice input on a low-tier phone by default', () => {
    runInAction(() => {
      modelStore.deviceTier = 'low';
      asrStore.userASROverride = null;
      asrStore.selectedTier = 'base';
      asrStore.downloadStates.base = 'ready';
    });
    const {getByTestId} = renderMic();
    expect(getByTestId('mic-button')).toBeTruthy();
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
