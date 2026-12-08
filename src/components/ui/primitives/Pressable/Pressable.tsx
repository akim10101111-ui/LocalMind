import React, {forwardRef, useState} from 'react';
import {
  Animated,
  Pressable as RNPressable,
  type HostInstance,
  type PressableProps as RNPressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import {useTheme} from '../../../../hooks';
import {useSynchronizedPress} from '../../../../hooks/useSynchronizedPress';

import {createStateLayerStyle} from './styles';

export type PressablePrimitiveProps = Omit<
  RNPressableProps,
  'style' | 'children'
> & {
  style?:
    | StyleProp<ViewStyle>
    | ((state: {pressed: boolean; disabled?: boolean}) => StyleProp<ViewStyle>);
  stateLayerColor?: string;
  children?: React.ReactNode;
};

/**
 * Design-system pressable. The press-in is short; release is deliberately
 * synchronized with the entrance of menus, sheets and screens.
 */
export const Pressable = forwardRef<HostInstance, PressablePrimitiveProps>(
  (
    {
      style,
      stateLayerColor,
      disabled,
      children,
      onPressIn,
      onPressOut,
      ...rest
    },
    ref,
  ) => {
    const theme = useTheme();
    const overlayColor = stateLayerColor ?? theme.colors.onSurface;
    const isDisabled = disabled === true ? true : undefined;
    const [isStateLayerVisible, setIsStateLayerVisible] = useState(false);
    const {
      animatedStyle,
      pressProgress,
      onPressIn: animatePressIn,
      onPressOut: animatePressOut,
    } = useSynchronizedPress();

    return (
      <RNPressable
        {...rest}
        ref={ref}
        disabled={disabled}
        onPressIn={event => {
          setIsStateLayerVisible(true);
          animatePressIn();
          onPressIn?.(event);
        }}
        onPressOut={event => {
          animatePressOut(() => setIsStateLayerVisible(false));
          onPressOut?.(event);
        }}
        accessibilityState={{
          ...(rest.accessibilityState ?? {}),
          ...(isDisabled ? {disabled: true} : {}),
        }}
        style={state => {
          const outer =
            typeof style === 'function'
              ? style({pressed: state.pressed, disabled: isDisabled})
              : style;
          return [outer, animatedStyle];
        }}>
        {state => {
          const overlay = createStateLayerStyle(theme, {
            state: {pressed: isStateLayerVisible, disabled: isDisabled},
            stateLayerColor: overlayColor,
          });
          const overlayOpacity = pressProgress.interpolate({
            inputRange: [0, 1],
            outputRange: [0, theme.colors.pressedStateOpacity],
          });
          return (
            <>
              {children}
              {overlay ? (
                <Animated.View
                  pointerEvents="none"
                  testID="ui-pressable-state-layer"
                  style={[overlay, {opacity: overlayOpacity}]}
                />
              ) : null}
            </>
          );
        }}
      </RNPressable>
    );
  },
);

Pressable.displayName = 'Pressable';
