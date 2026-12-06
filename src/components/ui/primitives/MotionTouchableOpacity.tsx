import React, {forwardRef} from 'react';
import {
  Animated,
  StyleSheet,
  TouchableOpacity,
  type HostInstance,
  type ViewStyle,
  type TouchableOpacityProps,
} from 'react-native';

import {useSynchronizedPress} from '../../../hooks';

/** TouchableOpacity with the shared SoRa press/release timing contract. */
const AnimatedTouchableOpacity =
  Animated.createAnimatedComponent(TouchableOpacity);

export const MotionTouchableOpacity = forwardRef<
  HostInstance,
  TouchableOpacityProps
>(({style, onPressIn, onPressOut, ...props}, ref) => {
  const {
    scale,
    onPressIn: animatePressIn,
    onPressOut: animatePressOut,
  } = useSynchronizedPress();
  const baseStyle = StyleSheet.flatten(style) ?? {};
  const baseTransform = Array.isArray(baseStyle.transform)
    ? baseStyle.transform
    : [];
  const animatedTransformStyle: ViewStyle = {
    ...baseStyle,
    transform: [...baseTransform, {scale}],
  };

  return (
    <AnimatedTouchableOpacity
      {...props}
      ref={ref}
      activeOpacity={1}
      style={animatedTransformStyle as any}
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
