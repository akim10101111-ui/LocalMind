import React, {forwardRef} from 'react';
import {
  Animated,
  StyleSheet,
  TouchableOpacity,
  type HostInstance,
  type TouchableOpacityProps,
} from 'react-native';

import {useSynchronizedPress} from '../../../../hooks';

/** TouchableOpacity with the shared SoRa press/release timing contract. */
const AnimatedTouchableOpacity =
  Animated.createAnimatedComponent(TouchableOpacity);

export const MotionTouchableOpacity = forwardRef<
  HostInstance,
  TouchableOpacityProps
>(({style, onPressIn, onPressOut, ...props}, ref) => {
  const {animatedStyle, onPressIn: animatePressIn, onPressOut: animatePressOut} =
    useSynchronizedPress();
  const baseStyle = StyleSheet.flatten(style) ?? {};
  const animatedTransformStyle = {
    ...baseStyle,
    transform: [
      ...(baseStyle.transform ?? []),
      ...animatedStyle.transform,
    ],
  };

  return (
    <AnimatedTouchableOpacity
      {...props}
      ref={ref}
      activeOpacity={1}
      style={animatedTransformStyle}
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
