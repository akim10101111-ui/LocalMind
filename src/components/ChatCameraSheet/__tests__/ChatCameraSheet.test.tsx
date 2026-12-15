import React from 'react';
import {fireEvent, waitFor} from '@testing-library/react-native';

import {render} from '../../../../jest/test-utils';
import {uiStore} from '../../../store';

const mockTakePhoto = jest.fn();
const mockRequestCameraPermission = jest.fn();
let mockHasCameraPermission = true;
const mockBackDevice = {id: 'back', name: 'Back Camera', position: 'back', hasFlash: true};
const mockFrontDevice = {id: 'front', name: 'Front Camera', position: 'front', hasFlash: false};

jest.mock('react-native-vision-camera', () => {
  const ReactModule = require('react');
  const {View} = require('react-native');
  const MockCamera = ReactModule.forwardRef((props: any, ref: any) => {
    ReactModule.useImperativeHandle(ref, () => ({takePhoto: mockTakePhoto}));
    ReactModule.useEffect(() => {
      props.onInitialized?.();
    }, [props.device?.id]);
    return <View testID={props.testID ?? 'mock-live-camera'} accessibilityLabel={props.device?.id} />;
  });
  return {
    Camera: MockCamera,
    useCameraDevice: jest.fn((position: string) =>
      position === 'front' ? mockFrontDevice : mockBackDevice,
    ),
    useCameraFormat: jest.fn(() => undefined),
    useCameraPermission: jest.fn(() => ({
      hasPermission: mockHasCameraPermission,
      requestPermission: mockRequestCameraPermission,
    })),
  };
});

jest.mock('../../Sheet', () => {
  const {View, Text} = require('react-native');
  const MockSheet: any = ({isVisible, title, children}: any) =>
    isVisible ? (
      <View testID="mock-camera-sheet">
        <Text>{title}</Text>
        {children}
      </View>
    ) : null;
  MockSheet.View = ({children, style}: any) => (
    <View style={style}>{children}</View>
  );
  return {Sheet: MockSheet};
});

import {ChatCameraSheet} from '../ChatCameraSheet';

describe('ChatCameraSheet', () => {
  beforeEach(() => {
    mockHasCameraPermission = true;
    mockTakePhoto.mockReset().mockResolvedValue({
      path: '/data/user/0/ai.localmind.app/cache/photo.jpg',
      width: 1600,
      height: 1200,
    });
    mockRequestCameraPermission.mockReset().mockResolvedValue(false);
  });

  it('renders the live in-app camera preview when permission is available', async () => {
    const {getByTestId, getByText} = render(
      <ChatCameraSheet
        isVisible
        onClose={jest.fn()}
        onCapture={jest.fn()}
      />,
    );

    expect(getByTestId('mock-camera-sheet')).toBeTruthy();
    expect(getByText(uiStore.language === 'ru' ? 'Сфотографировать' : 'Take a photo')).toBeTruthy();
    expect(await waitFor(() => getByTestId('ondrix-live-camera'))).toBeTruthy();
    await waitFor(() => {
      expect(
        getByTestId('ondrix-camera-capture').props.accessibilityState?.disabled,
      ).not.toBe(true);
    });
  });

  it('captures a photo and returns its file URI to the chat composer', async () => {
    const onCapture = jest.fn().mockResolvedValue(undefined);
    const onClose = jest.fn();
    const {getByTestId} = render(
      <ChatCameraSheet isVisible onClose={onClose} onCapture={onCapture} />,
    );

    await waitFor(() => {
      expect(getByTestId('ondrix-live-camera')).toBeTruthy();
      expect(
        getByTestId('ondrix-camera-capture').props.accessibilityState?.disabled,
      ).not.toBe(true);
    });
    fireEvent.press(getByTestId('ondrix-camera-capture'));

    await waitFor(() => {
      expect(mockTakePhoto).toHaveBeenCalledWith({
        flash: 'off',
        enableShutterSound: true,
      });
      expect(onCapture).toHaveBeenCalledWith(
        'file:///data/user/0/ai.localmind.app/cache/photo.jpg',
      );
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it('keeps the compact camera open and shows an inline error when capture fails', async () => {
    mockTakePhoto.mockRejectedValueOnce(new Error('camera capture failed'));
    const onCapture = jest.fn();
    const onClose = jest.fn();
    const {getByTestId, getByText} = render(
      <ChatCameraSheet isVisible onClose={onClose} onCapture={onCapture} />,
    );

    await waitFor(() => {
      expect(getByTestId('ondrix-camera-capture').props.accessibilityState?.disabled).not.toBe(true);
    });
    fireEvent.press(getByTestId('ondrix-camera-capture'));

    await waitFor(() => {
      expect(
        getByText(
          uiStore.language === 'ru'
            ? 'Не удалось сделать снимок. Попробуйте ещё раз.'
            : 'Could not capture the photo. Please try again.',
        ),
      ).toBeTruthy();
    });
    expect(onCapture).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('cycles the rear flash through off, auto and on with clear labels', async () => {
    const {getByTestId} = render(
      <ChatCameraSheet
        isVisible
        onClose={jest.fn()}
        onCapture={jest.fn()}
      />,
    );

    const flash = getByTestId('ondrix-camera-flash');
    const labels =
      uiStore.language === 'ru'
        ? {
            off: 'Вспышка выключена',
            auto: 'Вспышка: авто',
            on: 'Вспышка включена',
          }
        : {off: 'Flash off', auto: 'Flash auto', on: 'Flash on'};

    expect(flash.props.accessibilityLabel).toBe(labels.off);

    fireEvent.press(flash);
    expect(flash.props.accessibilityLabel).toBe(labels.auto);

    fireEvent.press(flash);
    expect(flash.props.accessibilityLabel).toBe(labels.on);

    fireEvent.press(flash);
    expect(flash.props.accessibilityLabel).toBe(labels.off);
  });

  it('disables the flash after switching to the front camera', async () => {
    const {getByTestId} = render(
      <ChatCameraSheet
        isVisible
        onClose={jest.fn()}
        onCapture={jest.fn()}
      />,
    );

    fireEvent.press(getByTestId('ondrix-camera-switch'));
    await waitFor(() => {
      expect(getByTestId('ondrix-live-camera').props.accessibilityLabel).toBe('front');
    });
    expect(
      getByTestId('ondrix-camera-flash').props.accessibilityState?.disabled,
    ).toBe(true);
  });

  it('switches between the back and front camera', async () => {
    const {getByTestId} = render(
      <ChatCameraSheet
        isVisible
        onClose={jest.fn()}
        onCapture={jest.fn()}
      />,
    );

    await waitFor(() => getByTestId('ondrix-live-camera'));
    fireEvent.press(getByTestId('ondrix-camera-switch'));
    await waitFor(() => expect(getByTestId('ondrix-live-camera').props.accessibilityLabel).toBe('front'));
  });

  it('shows an in-app permission action when camera access is denied', async () => {
    mockHasCameraPermission = false;
    const {getByTestId, getByText} = render(
      <ChatCameraSheet
        isVisible
        onClose={jest.fn()}
        onCapture={jest.fn()}
      />,
    );

    expect(getByText(uiStore.language === 'ru' ? 'Разрешите доступ к камере, чтобы сделать снимок.' : 'Allow camera access to take a photo.')).toBeTruthy();
    expect(getByTestId('ondrix-camera-request-permission')).toBeTruthy();
    await waitFor(() => {
      expect(mockRequestCameraPermission).toHaveBeenCalledTimes(1);
    });
  });
});
