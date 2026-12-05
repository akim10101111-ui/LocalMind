export const ACCESS_CONTROL = {BIOMETRY_ANY_OR_DEVICE_PASSCODE: 'BiometryAnyOrDevicePasscode'};
export const ACCESSIBLE = {WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'WhenUnlockedThisDeviceOnly'};
export const AUTHENTICATION_TYPE = {DEVICE_PASSCODE_OR_BIOMETRICS: 'DevicePasscodeOrBiometrics'};
export const BIOMETRY_TYPE = {FINGERPRINT: 'Fingerprint', FACE: 'Face', FACE_ID: 'FaceID'};
export const setGenericPassword = jest.fn(() => Promise.resolve({service: 'ai.sora.app-lock', storage: 'mock'}));
export const hasGenericPassword = jest.fn(() => Promise.resolve(false));
export const getSupportedBiometryType = jest.fn(() => Promise.resolve('Fingerprint'));
export const getGenericPassword = jest.fn(() => Promise.resolve({password: 'sora-biometric-lock-confirmation-v1', username: 'sora-device-owner'}));
export const resetGenericPassword = jest.fn(() => Promise.resolve(true));
