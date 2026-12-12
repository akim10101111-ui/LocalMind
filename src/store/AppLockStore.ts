import {makeAutoObservable, runInAction} from 'mobx';
import {Platform} from 'react-native';
import * as Keychain from 'react-native-keychain';
import {uiStore} from './UIStore';

const SERVICE = 'ai.sora.app-lock';
const USERNAME = 'sora-device-owner';
const SECRET = 'sora-biometric-lock-confirmation-v1';

const authenticationPrompt = () =>
  uiStore.language === 'ru'
    ? {title: 'Разблокировать Ondrix', subtitle: 'Подтверди личность, чтобы открыть приложение', cancel: 'Отмена'}
    : {title: 'Unlock Ondrix', subtitle: 'Authenticate to open the app', cancel: 'Cancel'};

export class AppLockStore {
  enabled = false;
  locked = false;
  available = false;
  biometryType: string | null = null;
  initialized = false;
  unlocking = false;
  error: string | null = null;
  private initializationPromise: Promise<void> | null = null;
  private backgroundedAt = 0;
  private readonly backgroundGraceMs = 30_000;

  constructor() {
    makeAutoObservable(this, {initializationPromise: false} as any);
  }

  private getAuthenticationOptions() {
    return {service: SERVICE, authenticationPrompt: authenticationPrompt()};
  }

  async initialize(): Promise<void> {
    if (this.initialized) return;
    if (this.initializationPromise) return this.initializationPromise;
    this.initializationPromise = (async () => {
      try {
        const [exists, biometryType] = await Promise.all([
          Keychain.hasGenericPassword({service: SERVICE}),
          Keychain.getSupportedBiometryType(),
        ]);
        runInAction(() => {
          this.enabled = exists === true;
          this.available = Platform.OS === 'android'
            ? biometryType === Keychain.BIOMETRY_TYPE.FINGERPRINT
            : !!biometryType;
          this.biometryType = biometryType || null;
          this.locked = this.enabled;
          this.initialized = true;
        });
      } catch {
        // If secure storage cannot tell us whether a lock exists, never assume
        // the app is unlocked. Keep the gate closed and let the unlock action
        // retry Keychain authentication once the system service recovers.
        runInAction(() => {
          this.available = false;
          this.biometryType = null;
          this.enabled = true;
          this.locked = true;
          this.error =
            uiStore.language === 'ru'
              ? 'Не удалось проверить защищённое хранилище. Приложение заблокировано ради безопасности. Повтори проверку.'
              : 'Secure storage could not be checked. The app is locked for your safety. Try again.';
          this.initialized = true;
        });
      } finally {
        this.initializationPromise = null;
      }
    })();
    return this.initializationPromise;
  }

  async enable(): Promise<void> {
    await this.initialize();
    const biometryType = await Keychain.getSupportedBiometryType();
    const supported = Platform.OS === 'android'
      ? biometryType === Keychain.BIOMETRY_TYPE.FINGERPRINT
      : !!biometryType;
    if (!supported) {
      throw new Error(
        uiStore.language === 'ru'
          ? 'На устройстве не настроена поддерживаемая биометрия.'
          : 'No supported biometric method is enrolled on this device.',
      );
    }
    const saved = await Keychain.setGenericPassword(USERNAME, SECRET, {
      service: SERVICE,
      accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_ANY_OR_DEVICE_PASSCODE,
      accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      authenticationPrompt: authenticationPrompt(),
    });
    if (!saved) {
      throw new Error(uiStore.language === 'ru' ? 'Не удалось сохранить защищённый ключ.' : 'Could not save the protected key.');
    }
    runInAction(() => {
      this.available = true;
      this.biometryType = biometryType;
      this.enabled = true;
      this.locked = false;
      this.error = null;
    });
  }

  async disable(): Promise<void> {
    const credentials = await Keychain.getGenericPassword(this.getAuthenticationOptions());
    if (!credentials || credentials.password !== SECRET) {
      throw new Error(
        uiStore.language === 'ru'
          ? 'Подтверждение не выполнено. Защита оставлена включённой.'
          : 'Authentication was not completed. App lock remains enabled.',
      );
    }
    const removed = await Keychain.resetGenericPassword({service: SERVICE});
    if (removed === false) {
      throw new Error(uiStore.language === 'ru' ? 'Не удалось отключить защиту.' : 'Could not disable app lock.');
    }
    runInAction(() => {
      this.enabled = false;
      this.locked = false;
      this.error = null;
    });
  }

  markBackgrounded(): void {
    this.backgroundedAt = Date.now();
  }

  resumeFromBackground(): void {
    const elapsed = this.backgroundedAt ? Date.now() - this.backgroundedAt : 0;
    this.backgroundedAt = 0;
    // Avoid repeatedly interrupting brief app switches (e.g. checking a
    // notification or switching to another app for a moment).
    if (elapsed >= this.backgroundGraceMs) {
      this.lock();
    }
  }

  lock(): void {
    if (this.enabled) {
      this.locked = true;
      this.error = null;
    }
  }

  async unlock(): Promise<boolean> {
    if (!this.enabled) {
      runInAction(() => { this.locked = false; this.error = null; });
      return true;
    }
    runInAction(() => { this.unlocking = true; this.error = null; });
    try {
      // Re-check the existence flag before asking for biometric auth. This
      // also lets a user recover cleanly when the first startup probe failed
      // transiently but no app-lock credential was ever configured.
      const credentialExists = await Keychain.hasGenericPassword({
        service: SERVICE,
      });
      if (!credentialExists) {
        runInAction(() => {
          this.enabled = false;
          this.locked = false;
          this.error = null;
        });
        return true;
      }

      const credentials = await Keychain.getGenericPassword(this.getAuthenticationOptions());
      if (!credentials || credentials.password !== SECRET) {
        throw new Error('Authentication was not completed.');
      }
      runInAction(() => { this.locked = false; this.error = null; });
      return true;
    } catch {
      runInAction(() => {
        this.locked = true;
        this.error = uiStore.language === 'ru'
          ? 'Не удалось подтвердить личность. Попробуй ещё раз.'
          : 'Authentication failed. Please try again.';
      });
      return false;
    } finally {
      runInAction(() => { this.unlocking = false; });
    }
  }
}

export const appLockStore = new AppLockStore();
appLockStore.initialize();
