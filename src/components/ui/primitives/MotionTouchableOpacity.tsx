import React, {forwardRef} from 'react';
import {
  Animated,
  StyleSheet,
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
  // The animation wrapper participates in layout too. Forward layout-only
  // dimensions so flex children do not collapse to their intrinsic content width.
  const layout = StyleSheet.flatten(style);
  const wrapperLayoutStyle = {
    flex: layout?.flex,
    flexGrow: layout?.flexGrow,
    flexShrink: layout?.flexShrink,
    flexBasis: layout?.flexBasis,
    alignSelf: layout?.alignSelf,
    width: layout?.width,
    height: layout?.height,
    minWidth: layout?.minWidth,
    maxWidth: layout?.maxWidth,
    minHeight: layout?.minHeight,
    maxHeight: layout?.maxHeight,
  };

  const {
    animatedStyle,
    onPressIn: animatePressIn,
    onPressOut: animatePressOut,
  } = useSynchronizedPress();

  return (
    <Animated.View
      collapsable={false}
      style={{...wrapperLayoutStyle, ...animatedStyle}}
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
