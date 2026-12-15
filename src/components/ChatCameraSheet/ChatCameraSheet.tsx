import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Linking, StyleSheet, View} from 'react-native';
import {ActivityIndicator, Button, IconButton, Text} from 'react-native-paper';
import {
  Camera,
  useCameraDevice,
  useCameraFormat,
  useCameraPermission,
} from 'react-native-vision-camera';

import {useTheme} from '../../hooks';
import {uiStore} from '../../store';
import {Sheet} from '../Sheet';

type FlashMode = 'off' | 'on' | 'auto';

interface ChatCameraSheetProps {
  isVisible: boolean;
  onClose: () => void;
  onCapture: (uri: string) => Promise<void> | void;
}

/**
 * In-app camera for chat attachments. The camera session exists only while
 * the sheet is visible; closing the sheet stops the sensor and releases its
 * preview surface instead of keeping the camera alive in the background.
 */
export const ChatCameraSheet: React.FC<ChatCameraSheetProps> = ({
  isVisible,
  onClose,
  onCapture,
}) => {
  const theme = useTheme();
  const isRu = uiStore.language === 'ru';
  const cameraRef = useRef<Camera>(null);
  const permissionAttemptedRef = useRef(false);
  const [position, setPosition] = useState<'back' | 'front'>('back');
  const [flashMode, setFlashMode] = useState<FlashMode>('off');
  const [isInitialized, setIsInitialized] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [cameraError, setCameraError] = useState('');

  const {hasPermission, requestPermission} = useCameraPermission();
  const device = useCameraDevice(position);
  const format = useCameraFormat(device, [
    {photoResolution: {width: 1600, height: 1200}},
  ]);

  const requestCameraAccess = useCallback(async () => {
    try {
      const granted = await requestPermission();
      setPermissionDenied(!granted);
      if (granted) {
        setCameraError('');
      }
    } catch (error) {
      console.warn('[Ondrix Camera] Permission request failed:', error);
      setPermissionDenied(true);
    }
  }, [requestPermission]);

  useEffect(() => {
    if (!isVisible) {
      permissionAttemptedRef.current = false;
      setIsInitialized(false);
      setIsCapturing(false);
      setCameraError('');
      setFlashMode('off');
      return;
    }

    if (!hasPermission && !permissionAttemptedRef.current) {
      permissionAttemptedRef.current = true;
      requestCameraAccess().catch(() => undefined);
    }
  }, [hasPermission, isVisible, requestCameraAccess]);

  const handleCameraError = useCallback(
    (error: unknown) => {
      console.warn('[Ondrix Camera] Preview failed:', error);
      setCameraError(
        isRu
          ? 'Не удалось запустить камеру. Закройте её и попробуйте ещё раз.'
          : 'Could not start the camera. Close it and try again.',
      );
    },
    [isRu],
  );

  const handleCapture = useCallback(async () => {
    if (!cameraRef.current || !isInitialized || isCapturing) {
      return;
    }

    setIsCapturing(true);
    setCameraError('');
    try {
      const photo = await cameraRef.current.takePhoto({
        flash: device?.hasFlash ? flashMode : 'off',
        enableShutterSound: true,
      });
      // VisionCamera returns an absolute filesystem path, not a file:// URI.
      await onCapture(`file://${photo.path}`);
      onClose();
    } catch (error) {
      console.warn('[Ondrix Camera] Photo capture failed:', error);
      setCameraError(
        isRu
          ? 'Не удалось сделать снимок. Попробуйте ещё раз.'
          : 'Could not capture the photo. Please try again.',
      );
    } finally {
      setIsCapturing(false);
    }
  }, [
    device?.hasFlash,
    flashMode,
    isCapturing,
    isInitialized,
    isRu,
    onCapture,
    onClose,
  ]);

  const handleSwitchCamera = () => {
    if (isCapturing) {
      return;
    }
    // Reset readiness before changing devices, not in an initial mount
    // effect. The preview may initialize before parent effects flush.
    setIsInitialized(false);
    if (position === 'back') {
      setFlashMode('off');
    }
    setPosition(current => (current === 'back' ? 'front' : 'back'));
  };

  const toggleFlash = () => {
    if (!device?.hasFlash || position === 'front') {
      return;
    }
    setFlashMode(current =>
      current === 'off' ? 'auto' : current === 'auto' ? 'on' : 'off',
    );
  };

  const cameraStatus = !hasPermission
    ? isRu
      ? 'Разрешите доступ к камере, чтобы сделать снимок.'
      : 'Allow camera access to take a photo.'
    : !device
      ? isRu
        ? 'Камера не найдена на этом устройстве.'
        : 'No camera was found on this device.'
      : cameraError;

  return (
    <Sheet
      title={isRu ? 'Сфотографировать' : 'Take a photo'}
      isVisible={isVisible}
      onClose={onClose}
      snapPoints={['62%']}
      enablePanDownToClose={!isCapturing}>
      <Sheet.View style={styles.sheetContent}>
        <View
          style={[
            styles.preview,
            {backgroundColor: '#000000', borderColor: theme.colors.outlineVariant},
          ]}>
          {isVisible && hasPermission && device ? (
            <Camera
              ref={cameraRef}
              style={StyleSheet.absoluteFill}
              device={device}
              format={format}
              isActive={isVisible}
              photo
              photoQualityBalance="speed"
              enableZoomGesture
              onInitialized={() => {
                setCameraError('');
                setIsInitialized(true);
              }}
              onError={handleCameraError}
              testID="ondrix-live-camera"
            />
          ) : null}

          {(!hasPermission || !device || cameraError) && (
            <View style={styles.statusOverlay}>
              <Text
                variant="bodyMedium"
                style={[
                  styles.statusText,
                  {color: theme.colors.onSurfaceVariant},
                ]}
                testID="ondrix-camera-status">
                {cameraStatus}
              </Text>
              {!hasPermission ? (
                <View style={styles.permissionActions}>
                  <Button
                    mode="contained"
                    onPress={requestCameraAccess}
                    buttonColor={theme.colors.primary}
                    textColor={theme.colors.onPrimary}
                    testID="ondrix-camera-request-permission">
                    {isRu ? 'Разрешить камеру' : 'Allow camera'}
                  </Button>
                  {permissionDenied ? (
                    <Button
                      mode="text"
                      onPress={() => Linking.openSettings()}
                      textColor={theme.colors.primary}>
                      {isRu ? 'Настройки приложения' : 'App settings'}
                    </Button>
                  ) : null}
                </View>
              ) : null}
            </View>
          )}

          {hasPermission && device ? (
            <View style={styles.topControls}>
              <IconButton
                icon={
                  flashMode === 'off'
                    ? 'flash-off'
                    : flashMode === 'auto'
                      ? 'flash-auto'
                      : 'flash'
                }
                mode="contained"
                containerColor={theme.colors.surfaceVariant}
                iconColor={theme.colors.onSurface}
                disabled={!device.hasFlash || position === 'front' || isCapturing}
                onPress={toggleFlash}
                accessibilityLabel={
                  isRu
                    ? flashMode === 'off'
                      ? 'Вспышка выключена'
                      : flashMode === 'auto'
                        ? 'Вспышка: авто'
                        : 'Вспышка включена'
                    : flashMode === 'off'
                      ? 'Flash off'
                      : flashMode === 'auto'
                        ? 'Flash auto'
                        : 'Flash on'
                }
                testID="ondrix-camera-flash"
              />
              <IconButton
                icon="camera-flip"
                mode="contained"
                containerColor={theme.colors.surfaceVariant}
                iconColor={theme.colors.onSurface}
                disabled={isCapturing}
                onPress={handleSwitchCamera}
                accessibilityLabel={
                  isRu ? 'Переключить камеру' : 'Switch camera'
                }
                testID="ondrix-camera-switch"
              />
            </View>
          ) : null}
        </View>

        <View style={styles.captureControls}>
          <View style={styles.captureHint}>
            <Text
              variant="bodySmall"
              style={{color: '#FFFFFFCC'}}>
              {isRu ? 'Снимок будет добавлен в сообщение' : 'The photo will be attached to your message'}
            </Text>
          </View>
          <View style={styles.shutterSlot}>
            <View
              style={[
                styles.shutterRing,
                {
                  borderColor: theme.colors.onSurface,
                },
                !(isInitialized && !isCapturing) && styles.shutterRingInactive,
              ]}>
              <IconButton
                icon="circle"
                size={48}
                iconColor="#FFFFFF"
                containerColor="#FFFFFF18"
                disabled={!isInitialized || isCapturing}
                onPress={handleCapture}
                accessibilityLabel={isRu ? 'Сделать снимок' : 'Take photo'}
                testID="ondrix-camera-capture"
              />
            </View>
            {isCapturing ? (
              <ActivityIndicator
                style={styles.captureProgress}
                color={theme.colors.onSurface}
              />
            ) : null}
          </View>
          <View style={styles.captureHint}>
            <Text
              variant="bodySmall"
              style={{color: '#FFFFFF99'}}>
              {isRu ? 'До 1600 пикселей' : 'Up to 1600 pixels'}
            </Text>
          </View>
        </View>
      </Sheet.View>
    </Sheet>
  );
};

const styles = StyleSheet.create({
  sheetContent: {
    flex: 1,
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  preview: {
    flex: 1,
    minHeight: 240,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    position: 'relative',
  },
  topControls: {
    position: 'absolute',
    top: 8,
    left: 8,
    right: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 4,
    borderRadius: 28,
    backgroundColor: '#00000044',
  },
  statusOverlay: {
    ...StyleSheet.absoluteFill,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  statusText: {
    textAlign: 'center',
    maxWidth: 280,
  },
  permissionActions: {
    alignItems: 'center',
    gap: 4,
  },
  captureControls: {
    minHeight: 100,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 26,
    backgroundColor: '#000000D9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  captureHint: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  shutterSlot: {
    width: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterRing: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterRingInactive: {
    opacity: 0.45,
  },
  captureProgress: {
    position: 'absolute',
  },
});
