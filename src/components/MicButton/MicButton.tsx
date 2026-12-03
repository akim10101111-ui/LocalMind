import React, {useContext, useState} from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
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

interface MicButtonProps {
  /** Start a voice capture. */
  onStart: () => void;
  style?: StyleProp<ViewStyle>;
  variant?: 'default' | 'waveform';
}

/**
 * The Android APK ships the base Whisper model. The first app start copies it
 * from APK assets to private app storage; while that one-time copy runs, the
 * control shows a small progress indicator instead of a download sheet.
 * iOS retains its existing model setup sheet because the APK asset is Android-only.
 */
export const MicButton: React.FC<MicButtonProps> = observer(
  ({onStart, style, variant = 'default'}) => {
    const theme = useTheme();
    const l10n = useContext(L10nContext);
    const [setupOpen, setSetupOpen] = useState(false);

    if (!asrStore.asrAvailable) {
      return null;
    }

    const icon =
      variant === 'waveform' ? (
        <VoiceWaveformIcon width={22} height={22} color={theme.colors.onSecondary} />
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
            backgroundColor: theme.colors.secondary,
          }
        : undefined;

    if (asrStore.isSelectedTierReady) {
      return (
        <Pressable
          style={[styles.button, variantStyle, style]}
          onPress={onStart}
          disabled={asrStore.captureState === 'requesting_perm'}
          accessibilityRole="button"
          accessibilityLabel={l10n.voiceInput.micLabel}
          testID="mic-button">
          {icon}
        </Pressable>
      );
    }

    if (Platform.OS === 'android') {
      return (
        <Pressable
          style={[styles.button, variantStyle, style]}
          disabled
          accessibilityRole="button"
          accessibilityLabel={isRuReadyLabel(l10n)}
          accessibilityState={{disabled: true}}
          testID="mic-button-installing">
          <ActivityIndicator size="small" color={theme.colors.primary} />
        </Pressable>
      );
    }

    return (
      <>
        <Pressable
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

const isRuReadyLabel = (l10n: any) =>
  l10n.voiceInput?.setupLabel ?? 'Voice input is preparing';
