import React, {forwardRef} from 'react';
import {
  Animated,
  StyleSheet,
  TouchableOpacity,
  type HostInstance,
  type TouchableOpacityProps,
} from 'react-native';

import {useSynchronizedPress} from '../../../hooks/useSynchronizedPress';

const AnimatedTouchableOpacity =
  Animated.createAnimatedComponent(TouchableOpacity);

/**
 * Native touchable with lightweight native-driver feedback.
 * Animate the touch target itself instead of adding a native wrapper
 * around every button and drawer row.
 */
export const MotionTouchableOpacity = forwardRef<
  HostInstance,
  TouchableOpacityProps
>(({style, onPressIn, onPressOut, ...props}, ref) => {
  const {
    scale,
    animatedStyle,
    onPressIn: animatePressIn,
    onPressOut: animatePressOut,
  } = useSynchronizedPress();
  const flattenedStyle = StyleSheet.flatten(style);
  const {transform: existingTransform, ...baseStyle} = flattenedStyle ?? {};
  const preservedTransforms = Array.isArray(existingTransform)
    ? existingTransform
    : [];

  return (
    <AnimatedTouchableOpacity
      {...props}
      ref={ref}
      activeOpacity={1}
      style={[
        baseStyle,
        {
          transform: [...preservedTransforms, {scale}],
        },
      ]}
      onPressIn={event => {
        animatePressIn();
        onPressIn?.(event);
      }}
      onPressOut={event => {
        animatePressOut();
        onPressOut?.(event);
      }}
    />
  );
});

MotionTouchableOpacity.displayName = 'MotionTouchableOpacity';
