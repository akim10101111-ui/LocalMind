import {
  BottomSheetModal,
  BottomSheetModalProps,
  BottomSheetView,
  useBottomSheetTimingConfigs,
} from '@gorhom/bottom-sheet';
import React, {forwardRef, useCallback, useLayoutEffect, useMemo, useRef} from 'react';
import {Easing} from 'react-native-reanimated';
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import {BottomSheetModalMethods} from '@gorhom/bottom-sheet/lib/typescript/types';
import {Text} from 'react-native-paper';
import {CloseIcon} from '../../assets/icons';
import {useTheme} from '../../hooks';
import {motion} from '../../theme/tokens';
import {styles} from './styles';
import {View} from 'react-native';
import {MotionTouchableOpacity as TouchableOpacity} from '../ui/primitives/MotionTouchableOpacity';
import {CustomBackdrop} from './CustomBackdrop';
import {Actions} from './Actions';
import {SheetBackground} from './SheetBackground';
import {SheetHandle} from './SheetHandle';
import {SheetScrollView} from './SheetScrollView';
import {SheetAwareNativeInput} from '../TextInput/SheetAwareNativeInput';
import {DismissKeyboardOnRotation} from './DismissKeyboardOnRotation';
import {fullHeightSnapPoint, resolveSnapPoints} from './snapPoints';

export interface SheetProps extends Partial<BottomSheetModalProps> {
  children?: React.ReactNode;
  title?: string;
  isVisible?: boolean;
  onClose?: () => void;
  displayFullHeight?: boolean;
  showCloseButton?: boolean;
}

interface SheetComponent
  extends React.ForwardRefExoticComponent<
    SheetProps & React.RefAttributes<BottomSheetModalMethods>
  > {
  ScrollView: typeof SheetScrollView;
  View: typeof BottomSheetView;
  Actions: typeof Actions;
  TextInput: typeof SheetAwareNativeInput;
}

export const Sheet = forwardRef(
  (
    {
      children,
      title,
      isVisible,
      displayFullHeight,
      onClose,
      showCloseButton = true,
      snapPoints: requestedSnapPoints,
      ...props
    }: SheetProps,
    ref: React.Ref<BottomSheetModalMethods>,
  ) => {
    const insets = useSafeAreaInsets();
    const innerRef = useRef<BottomSheetModalMethods>(null);

    // Keep an internal ref for all lifecycle work while forwarding either
    // callback or object refs to callers. The previous current-value check
    // silently ignored object refs on the first render (when current is null).
    const setSheetRef = useCallback(
      (instance: BottomSheetModalMethods | null) => {
        innerRef.current = instance;
        if (typeof ref === 'function') {
          ref(instance);
        } else if (ref) {
          (ref as React.MutableRefObject<BottomSheetModalMethods | null>).current =
            instance;
        }
      },
      [ref],
    );

    const theme = useTheme();
    // Bottom Sheet evaluates its easing on Reanimated's UI Runtime. Use the
    // library hook so the timing configuration is a Reanimated worklet, not
    // a React Native JS function crossing runtimes (which crashes Worklets).
    const animationConfigs = useBottomSheetTimingConfigs({
      duration: motion.surface.enter,
      easing: Easing.out(Easing.cubic),
    });

    // Start/close the native sheet in the layout phase. Waiting for a
    // passive effect leaves a painted frame where the trigger has already
    // reacted but the sheet has not begun opening.
    const hasAppliedVisibilityRef = useRef(false);
    useLayoutEffect(() => {
      if (!hasAppliedVisibilityRef.current) {
        hasAppliedVisibilityRef.current = true;
        if (isVisible) {
          innerRef.current?.present();
        }
        return;
      }
      if (isVisible) {
        innerRef.current?.present();
      } else {
        innerRef.current?.close();
      }
    }, [isVisible]);

    // Gorhom invokes onDismiss after the close animation. Do not call close()
    // again or notify the parent early from here: doing so dispatches the
    // close callback twice for button-driven dismissals.
    const handleModalDismiss = () => {
      onClose?.();
    };

    const handleRequestClose = () => {
      innerRef.current?.close();
    };

    const {height: containerHeight} = useSafeAreaFrame();
    const snapPoints = useMemo(() => {
      if (displayFullHeight) {
        return [fullHeightSnapPoint(containerHeight, insets.top)];
      }
      return resolveSnapPoints(
        requestedSnapPoints,
        containerHeight,
        insets.top,
      );
    }, [displayFullHeight, containerHeight, insets.top, requestedSnapPoints]);

    return (
      <BottomSheetModal
        ref={setSheetRef}
        maxDynamicContentSize={fullHeightSnapPoint(containerHeight, insets.top)}
        topInset={insets.top}
        enableDynamicSizing={!snapPoints}
        stackBehavior="push"
        backdropComponent={CustomBackdrop}
        backgroundComponent={SheetBackground}
        handleComponent={SheetHandle}
        keyboardBlurBehavior="restore"
        activeOffsetY={[-1, 1]}
        failOffsetX={[-5, 5]}
        backgroundStyle={{
          backgroundColor: theme.colors.background,
        }}
        snapPoints={snapPoints}
        onDismiss={handleModalDismiss}
        animationConfigs={props.animationConfigs ?? animationConfigs}
        // Disable accessible to allow Appium/e2e tests to access child elements on iOS
        // See: https://github.com/gorhom/react-native-bottom-sheet/issues/1141
        accessible={false}
        {...props}>
        <DismissKeyboardOnRotation />
        <View style={styles.header}>
          {title && <Text variant="titleMedium">{title}</Text>}
          {showCloseButton && (
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={handleRequestClose}
              hitSlop={10}
              testID="sheet-close-button"
              accessibilityLabel="Close"
              accessibilityRole="button">
              <CloseIcon stroke={theme.colors.primary} />
            </TouchableOpacity>
          )}
        </View>
        {children}
      </BottomSheetModal>
    );
  },
) as SheetComponent;

Sheet.displayName = 'Sheet';
Sheet.ScrollView = SheetScrollView;
Sheet.View = BottomSheetView;
Sheet.Actions = Actions;
Sheet.TextInput = SheetAwareNativeInput;
