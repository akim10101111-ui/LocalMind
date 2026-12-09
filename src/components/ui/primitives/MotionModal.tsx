import React, {useEffect, useRef, useState} from 'react';
import {
  Animated,
  Easing,
  Modal as NativeModal,
  type ModalProps as NativeModalProps,
} from 'react-native';
import {useReducedMotion} from 'react-native-reanimated';

import {motion} from '../../../theme/tokens';

export type MotionModalProps = Omit<
  NativeModalProps,
  'visible' | 'animationType'
> & {
  visible: boolean;
  transition?: 'fade' | 'slide';
};

/**
 * Native modal shell with the same duration/easing as the rest of the app.
 * Keeps the native modal mounted until the exit animation finishes.
 */
export const MotionModal: React.FC<MotionModalProps> = ({
  visible,
  transition = 'slide',
  children,
  onDismiss,
  ...props
}) => {
  const [isMounted, setIsMounted] = useState(visible);
  // Start at the hidden state even when the modal is initially visible; otherwise\n  // first-mount modals skip their entrance and appear ahead of their backdrop.\n  const progress = useRef(new Animated.Value(0)).current;
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    progress.stopAnimation();
    if (visible) {
      if (!isMounted) {
        setIsMounted(true);
        progress.setValue(reduceMotion ? 1 : 0);
        return undefined;
      }
      if (reduceMotion) {
        progress.setValue(1);
        return undefined;
      }
      const frame = requestAnimationFrame(() => {
        Animated.timing(progress, {
          toValue: 1,
          duration: motion.surface.enter,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start();
      });
      return () => cancelAnimationFrame(frame);
    }

    if (!isMounted) {
      progress.setValue(0);
      return undefined;
    }
    if (reduceMotion) {
      progress.setValue(0);
      setIsMounted(false);
      return undefined;
    }

    Animated.timing(progress, {
      toValue: 0,
      duration: motion.surface.exit,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({finished}) => {
      if (finished) {
        setIsMounted(false);
      }
    });
    return undefined;
  }, [isMounted, progress, reduceMotion, visible]);

  const animatedStyle = {
    flex: 1,
    opacity: progress,
    transform:
      transition === 'slide'
        ? [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [18, 0],
              }),
            },
          ]
        : undefined,
  };

  return (
    <NativeModal
      {...props}
      visible={isMounted}
      transparent={props.transparent ?? true}
      animationType="none"
      onDismiss={onDismiss}>
      <Animated.View style={animatedStyle}>{children}</Animated.View>
    </NativeModal>
  );
};
