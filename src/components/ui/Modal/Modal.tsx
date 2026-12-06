import React, {useEffect, useRef, useState} from 'react';
import {Animated, Easing, View} from 'react-native';
import {Portal} from 'react-native-paper';

import {useTheme} from '../../../hooks';
import {motion} from '../../../theme/tokens';
import {Header} from '../Header';

import type {CommonDSProps} from '../types';

import {Actions, type ActionConfig} from '../Sheet/Actions';
import {createStyles} from './styles';

export type ModalProps = Omit<CommonDSProps, 'disabled'> & {
  isVisible?: boolean;
  onDismiss?: () => void;
  title?: string;
  subtitle?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  align?: 'leading' | 'center';
  children?: React.ReactNode;
};

interface ModalComponent extends React.FC<ModalProps> {
  Actions: typeof Actions;
}

/**
 * Full-screen portal modal with a real, reversible entrance/exit transition.
 * It remains mounted through the exit phase so content never disappears
 * before its closing motion completes.
 */
const ModalBase: React.FC<ModalProps> = ({
  testID = 'ui-modal',
  style,
  isVisible = false,
  onDismiss,
  title,
  subtitle,
  leading,
  trailing,
  align,
  children,
}) => {
  const theme = useTheme();
  const styles = createStyles(theme);
  const [isMounted, setIsMounted] = useState(isVisible);
  const progress = useRef(new Animated.Value(isVisible ? 1 : 0)).current;

  useEffect(() => {
    progress.stopAnimation();
    if (isVisible) {
      setIsMounted(true);
      progress.setValue(0);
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
        onDismiss?.();
      }
    });
    return undefined;
  }, [isVisible, isMounted, onDismiss, progress]);

  if (!isMounted) {
    return null;
  }

  return (
    <Portal>
      <Animated.View
        testID={testID}
        accessibilityViewIsModal
        style={[
          styles.surface,
          style,
          {
            opacity: progress,
            transform: [
              {
                translateY: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [10, 0],
                }),
              },
            ],
          },
        ]}>
        {(title || subtitle || leading || trailing) && (
          <Header
            title={title}
            subtitle={subtitle}
            leading={leading}
            trailing={trailing}
            align={align}
          />
        )}
        <View style={styles.body}>{children}</View>
      </Animated.View>
    </Portal>
  );
};

export const Modal = ModalBase as ModalComponent;
Modal.Actions = Actions;

export type {ActionConfig};
