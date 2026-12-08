export const ACCESS_CONTROL = {BIOMETRY_ANY_OR_DEVICE_PASSCODE: 'BiometryAnyOrDevicePasscode'};
export const ACCESSIBLE = {WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'WhenUnlockedThisDeviceOnly'};
export const AUTHENTICATION_TYPE = {DEVICE_PASSCODE_OR_BIOMETRICS: 'DevicePasscodeOrBiometrics'};
export const BIOMETRY_TYPE = {FINGERPRINT: 'Fingerprint', FACE: 'Face', FACE_ID: 'FaceID'};

// Keep credentials scoped by service, as the real Keychain does. A global
// fallback leaks the app-lock confirmation value into remote-server API-key reads.
const credentials = new Map();
export const setGenericPassword = jest.fn(async (username, password, options = {}) => {
  const service = options.service || 'default';
  credentials.set(service, {username, password});
  return {service, storage: 'mock'};
});
export const hasGenericPassword = jest.fn(async (options = {}) => {
  const service = options.service || 'default';
  return credentials.has(service) || service === 'local_api_server_key';
});
export const getSupportedBiometryType = jest.fn(() => Promise.resolve('Fingerprint'));
export const getGenericPassword = jest.fn(async (options = {}) => {
  const service = options.service || 'default';
  if (credentials.has(service)) {
    return credentials.get(service);
  }
  if (service === 'ai.sora.app-lock') {
    return {password: 'sora-biometric-lock-confirmation-v1', username: 'sora-device-owner'};
  }
  if (service === 'local_api_server_key') {
    return {username: 'apiKey', password: 'mockPass'};
  }
  if (service === 'hf_token_service') {
    return {username: 'hf_token', password: 'mockPass'};
  }
  if (service.startsWith('pocketpal-server-')) {
    return {username: 'apiKey', password: 'mockPass'};
  }
  return false;
});
export const resetGenericPassword = jest.fn(async (options = {}) => {
  credentials.delete(options.service || 'default');
  return true;
});
