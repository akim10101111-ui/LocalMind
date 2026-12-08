import * as Keychain from 'react-native-keychain';
import {AppLockStore} from '../AppLockStore';

const keychain = Keychain as jest.Mocked<typeof Keychain>;

describe('AppLockStore', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    keychain.hasGenericPassword.mockResolvedValue(false);
    keychain.getSupportedBiometryType.mockResolvedValue(Keychain.BIOMETRY_TYPE.FINGERPRINT);
    keychain.setGenericPassword.mockResolvedValue({service: 'ai.sora.app-lock', storage: 'mock'} as any);
    keychain.getGenericPassword.mockResolvedValue({username: 'sora-device-owner', password: 'sora-biometric-lock-confirmation-v1'} as any);
    keychain.resetGenericPassword.mockResolvedValue(true);
  });

  it('starts unlocked when no protected credential exists', async () => {
    const store = new AppLockStore();
    await store.initialize();
    expect(store.enabled).toBe(false);
    expect(store.locked).toBe(false);
    expect(store.available).toBe(true);
  });

  it('fails closed until secure storage can verify whether a lock exists', async () => {
    keychain.hasGenericPassword.mockRejectedValue(
      new Error('Keystore is temporarily unavailable'),
    );
    const store = new AppLockStore();

    await store.initialize();

    expect(store.enabled).toBe(true);
    expect(store.locked).toBe(true);
    expect(store.available).toBe(false);
    expect(store.error).toMatch(/защищённое хранилище|secure storage/i);

    // If a lock was configured, retry still requires the protected credential.
    keychain.hasGenericPassword.mockResolvedValue(true);
    await expect(store.unlock()).resolves.toBe(true);
    expect(store.enabled).toBe(true);
    expect(store.locked).toBe(false);
    expect(store.error).toBeNull();
  });

  it('unlocks safely after storage recovers and confirms no lock was configured', async () => {
    keychain.hasGenericPassword.mockRejectedValue(
      new Error('Keystore is temporarily unavailable'),
    );
    const store = new AppLockStore();

    await store.initialize();
    expect(store.locked).toBe(true);

    keychain.hasGenericPassword.mockResolvedValue(false);
    await expect(store.unlock()).resolves.toBe(true);
    expect(store.enabled).toBe(false);
    expect(store.locked).toBe(false);
    expect(keychain.getGenericPassword).not.toHaveBeenCalled();
  });

  it('locks at startup when a protected credential already exists', async () => {
    keychain.hasGenericPassword.mockResolvedValue(true);
    const store = new AppLockStore();
    await store.initialize();
    expect(store.enabled).toBe(true);
    expect(store.locked).toBe(true);
  });

  it('stores the lock behind biometric or device authentication', async () => {
    const store = new AppLockStore();
    await store.initialize();
    await store.enable();
    expect(keychain.setGenericPassword).toHaveBeenCalledWith(
      'sora-device-owner',
      'sora-biometric-lock-confirmation-v1',
      expect.objectContaining({
        service: 'ai.sora.app-lock',
        accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_ANY_OR_DEVICE_PASSCODE,
      }),
    );
    expect(store.enabled).toBe(true);
    expect(store.locked).toBe(false);
  });

  it('does not enable the feature when no biometric method is enrolled', async () => {
    keychain.getSupportedBiometryType.mockResolvedValue(null);
    const store = new AppLockStore();
    await store.initialize();
    await expect(store.enable()).rejects.toThrow(/biometric|биометри/i);
    expect(keychain.setGenericPassword).not.toHaveBeenCalled();
    expect(store.enabled).toBe(false);
  });

  it('locks when requested and authenticates before unlocking', async () => {
    const store = new AppLockStore();
    await store.initialize();
    await store.enable();
    store.lock();
    expect(store.locked).toBe(true);
    await expect(store.unlock()).resolves.toBe(true);
    expect(store.locked).toBe(false);
  });

  it('keeps the app locked when authentication is cancelled or rejected', async () => {
    const store = new AppLockStore();
    await store.initialize();
    await store.enable();
    store.lock();
    keychain.hasGenericPassword.mockResolvedValue(true);
    keychain.getGenericPassword.mockResolvedValue(false);
    await expect(store.unlock()).resolves.toBe(false);
    expect(store.locked).toBe(true);
    expect(store.error).toMatch(/подтвердить|authentication/i);
  });

  it('requires authentication before the lock can be disabled', async () => {
    const store = new AppLockStore();
    await store.initialize();
    await store.enable();
    keychain.getGenericPassword.mockResolvedValue(false);
    await expect(store.disable()).rejects.toThrow(/authentication|подтверждение/i);
    expect(keychain.resetGenericPassword).not.toHaveBeenCalled();
    expect(store.enabled).toBe(true);
  });
});
