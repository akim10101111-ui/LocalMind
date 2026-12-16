import React, {useContext, useState} from 'react';
import {
  ActivityIndicator,
  Platform,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import {observer} from 'mobx-react';

import {MicSetupSheet} from '../MicSetupSheet';
import {useTheme} from '../../hooks';
import {asrStore} from '../../store';
import {L10nContext} from '../../utils';
import {MicrophoneIcon, VoiceWaveformIcon} from '../../assets/icons';

import {styles} from './styles';
import {Pressable} from '../ui/primitives/Pressable/Pressable';

interface MicButtonProps {
  /** Start a voice capture. */
  onStart: () => void;
  style?: StyleProp<ViewStyle>;
  variant?: 'default' | 'waveform';
}

export const MicButton: React.FC<MicButtonProps> = observer(
  ({onStart, style, variant = 'default'}) => {
    const theme = useTheme();
    const l10n = useContext(L10nContext);
    const [setupOpen, setSetupOpen] = useState(false);
    const [preparing, setPreparing] = useState(false);

    if (!asrStore.asrAvailable) {
      return null;
    }

    const icon =
      variant === 'waveform' ? (
        <VoiceWaveformIcon
          width={22}
          height={22}
          color={theme.colors.onSurfaceVariant}
        />
      ) : (
        <MicrophoneIcon
          width={18}
          height={18}
          color={theme.colors.onSurfaceVariant}
        />
      );

    const variantStyle =
      variant === 'waveform'
        ? {
            width: 40,
            height: 40,
            borderRadius: 20,
            marginLeft: 0,
            backgroundColor: theme.colors.surfaceVariant,
          }
        : undefined;

    const disabled =
      preparing || asrStore.captureState === 'requesting_perm';

    const handleStart = async () => {
      if (disabled) {
        return;
      }
      if (Platform.OS === 'android' && !asrStore.isSelectedTierReady) {
        setPreparing(true);
        try {
          const ready = await asrStore.ensureBundledBaseModel();
          if (ready) {
            onStart();
          }
        } catch (error) {
          console.warn('[MicButton] bundled voice model setup failed:', error);
        } finally {
          setPreparing(false);
        }
        return;
      }
      if (asrStore.isSelectedTierReady) {
        onStart();
      }
    };

    if (Platform.OS === 'android') {
      return (
        <Pressable
          hitSlop={2}
          style={[styles.button, variantStyle, style]}
          onPress={handleStart}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={l10n.voiceInput.micLabel}
          accessibilityState={{busy: preparing, disabled}}
          testID="mic-button">
          {preparing ? (
            <ActivityIndicator size="small" color={theme.colors.onSurfaceVariant} />
          ) : (
            icon
          )}
        </Pressable>
      );
    }

    if (asrStore.isSelectedTierReady) {
      return (
        <Pressable
          hitSlop={2}
          style={[styles.button, variantStyle, style]}
          onPress={handleStart}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={l10n.voiceInput.micLabel}
          testID="mic-button">
          {icon}
        </Pressable>
      );
    }

    return (
      <>
        <Pressable
          hitSlop={2}
          style={[styles.button, variantStyle, style]}
          onPress={() => setSetupOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={l10n.voiceInput.setupLabel}
          testID="mic-button-setup">
          {icon}
        </Pressable>
        {setupOpen && <MicSetupSheet onClosed={() => setSetupOpen(false)} />}
      </>
    );
  },
);
