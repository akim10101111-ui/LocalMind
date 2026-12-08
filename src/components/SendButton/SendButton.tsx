import * as React from 'react';
import {
  GestureResponderEvent,
  StyleSheet,
  TouchableOpacityProps,
} from 'react-native';

import {useTheme} from '../../hooks';
import {MotionTouchableOpacity as TouchableOpacity} from '../ui/primitives/MotionTouchableOpacity';

import {L10nContext} from '../../utils';
import {SendIcon} from '../../assets/icons';

export interface SendButtonPropsAdditionalProps {
  touchableOpacityProps?: TouchableOpacityProps;
  color?: string;
}

export interface SendButtonProps extends SendButtonPropsAdditionalProps {
  /** Callback for send button tap event */
  onPress: () => void;
}

export const SendButton = ({
  onPress,
  color,
  touchableOpacityProps,
}: SendButtonProps) => {
  const l10n = React.useContext(L10nContext);
  const theme = useTheme();
  const handlePress = (event: GestureResponderEvent) => {
    onPress();
    touchableOpacityProps?.onPress?.(event);
  };

  return (
    <TouchableOpacity
      accessibilityLabel={l10n.components.sendButton.accessibilityLabel}
      accessibilityRole="button"
      testID="send-button"
      {...touchableOpacityProps}
      onPress={handlePress}
      activeOpacity={0.82}
      style={[styles.sendButton, {backgroundColor: theme.colors.primary}]}>
      {theme.icons?.sendButtonIcon?.() ?? (
        <SendIcon
          stroke={color ?? theme.colors.inverseOnSurface}
          width={21}
          height={21}
        />
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  sendButton: {
    marginLeft: 2,
    // Minimum 44pt touch target for comfortable one-handed use.
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
