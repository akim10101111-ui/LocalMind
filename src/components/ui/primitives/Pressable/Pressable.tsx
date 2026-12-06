import React, {forwardRef} from 'react';
import {
  Pressable as RNPressable,
  View,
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
    const {
      animatedStyle,
      onPressIn: animatePressIn,
      onPressOut: animatePressOut,
    } = useSynchronizedPress();

    return (
      <RNPressable
        {...rest}
        ref={ref}
        disabled={disabled}
        onPressIn={event => {
          animatePressIn();
          onPressIn?.(event);
        }}
        onPressOut={event => {
          animatePressOut();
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
            state: {pressed: state.pressed, disabled: isDisabled},
            stateLayerColor: overlayColor,
          });
          return (
            <>
              {children}
              {overlay ? (
                <View
                  pointerEvents="none"
                  testID="ui-pressable-state-layer"
                  style={overlay}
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
