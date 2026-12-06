import React, {forwardRef} from 'react';
import {
  Animated,
  TouchableOpacity,
  type HostInstance,
  type TouchableOpacityProps,
} from 'react-native';

import {useSynchronizedPress} from '../../../hooks/useSynchronizedPress';

/**
 * Native touchable with the shared SoRa press/release timing contract.
 * Animation lives on a wrapper so the touchable keeps its native style,
 * measurement and accessibility types untouched (notably for menu anchors).
 */
export const MotionTouchableOpacity = forwardRef<
  HostInstance,
  TouchableOpacityProps
>(({style, onPressIn, onPressOut, ...props}, ref) => {
  const {
    animatedStyle,
    onPressIn: animatePressIn,
    onPressOut: animatePressOut,
  } = useSynchronizedPress();

  return (
    <Animated.View
      collapsable={false}
      style={animatedStyle}
      pointerEvents="box-none">
      <TouchableOpacity
        {...props}
        ref={ref}
        activeOpacity={1}
        style={style}
        onPressIn={event => {
          animatePressIn();
          onPressIn?.(event);
        }}
        onPressOut={event => {
          animatePressOut();
          onPressOut?.(event);
        }}
      />
    </Animated.View>
  );
});

MotionTouchableOpacity.displayName = 'MotionTouchableOpacity';
