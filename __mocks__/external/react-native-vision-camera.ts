export const Camera = 'Camera';
const backDevice = {
  id: 'back',
  name: 'Back Camera',
  position: 'back',
  devices: [],
};
export const useCameraDevice = jest.fn(() => backDevice);
// The production camera sheet selects a stable photo format when available.
export const useCameraFormat = jest.fn(() => undefined);
export const useCameraDevices = jest.fn(() => [backDevice]);
export const getCameraDevice = (devices: any[], position: string) =>
  devices.find(d => d.position === position);
export const useCameraPermission = jest.fn(() => ({
  hasPermission: true,
  requestPermission: jest.fn(),
}));
export const useCodeScanner = jest.fn(config => config);
