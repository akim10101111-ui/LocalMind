import React from 'react';
import {fireEvent, render, waitFor} from '../../../jest/test-utils';
import {runInAction} from 'mobx';

import {appLockStore} from '../../store';
import {AppLockOverlay} from '../AppLockOverlay';

describe('AppLockOverlay', () => {
  let unlock: jest.SpyInstance;

  beforeEach(async () => {
    await appLockStore.initialize();
    jest.clearAllMocks();
    runInAction(() => {
      appLockStore.initialized = true;
      appLockStore.enabled = true;
      appLockStore.available = true;
      appLockStore.locked = true;
      appLockStore.unlocking = false;
      appLockStore.error = null;
    });
    unlock = jest.spyOn(appLockStore, 'unlock').mockImplementation(async () => {
      runInAction(() => {
        appLockStore.unlocking = true;
      });
      await Promise.resolve();
      runInAction(() => {
        appLockStore.unlocking = false;
        appLockStore.error = 'Authentication failed. Please try again.';
        appLockStore.locked = true;
      });
      return false;
    });
  });

  afterEach(() => {
    unlock.mockRestore();
    runInAction(() => {
      appLockStore.initialized = false;
      appLockStore.enabled = false;
      appLockStore.available = false;
      appLockStore.locked = false;
      appLockStore.unlocking = false;
      appLockStore.error = null;
    });
  });

  it('does not reopen the biometric prompt automatically after a cancelled attempt', async () => {
    const {getByTestId} = render(<AppLockOverlay />);

    await waitFor(() => {
      expect(unlock).toHaveBeenCalledTimes(1);
      expect(getByTestId('sora-app-lock-unlock')).toBeTruthy();
    });

    // The failed result changes unlocking from true back to false. That
    // transition must not launch another automatic biometric prompt.
    expect(unlock).toHaveBeenCalledTimes(1);
  });

  it('keeps an explicit retry available after the automatic attempt fails', async () => {
    const {getByTestId} = render(<AppLockOverlay />);

    await waitFor(() => expect(unlock).toHaveBeenCalledTimes(1));
    fireEvent.press(getByTestId('sora-app-lock-unlock'));

    await waitFor(() => expect(unlock).toHaveBeenCalledTimes(2));
  });
});
