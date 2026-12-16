import React, {useMemo, useState} from 'react';
import {ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, TextInput, View} from 'react-native';
import {observer} from 'mobx-react';
import {Icon, Text} from 'react-native-paper';
import {SafeAreaView} from 'react-native-safe-area-context';

import {MicButton} from '../../components/MicButton/MicButton';
import {VoiceRecordingBar} from '../../components/VoiceRecordingBar/VoiceRecordingBar';
import {useTheme, useVoiceCapture} from '../../hooks';
import {asrStore, chatSessionStore, uiStore} from '../../store';
import {ROUTES} from '../../utils/navigationConstants';
import {OndrixLogo} from '../../assets/icons';

type ScreenProps = any;

export const QwenVoiceScreen: React.FC<ScreenProps> = observer(({navigation}) => {
  const theme = useTheme();
  const isRu = uiStore.language === 'ru';
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [transcript, setTranscript] = useState('');
  const [captureStarted, setCaptureStarted] = useState(false);
  const capture = useVoiceCapture({
    onTranscript: text => {
      setTranscript(current => current.trim() ? `${current.trim()} ${text}` : text);
      setCaptureStarted(false);
    },
  });
  const isRecording = asrStore.captureState === 'recording' || asrStore.captureState === 'requesting_perm';
  const isTranscribing = asrStore.captureState === 'transcribing';
  const hasTranscript = transcript.trim().length > 0;

  const startCapture = () => {
    setTranscript('');
    setCaptureStarted(true);
    capture.start();
  };

  const stopCapture = () => capture.stop();
  const cancelCapture = () => {
    capture.cancel();
    setCaptureStarted(false);
  };

  const openChat = () => {
    const prompt = transcript.trim();
    if (!prompt) return;
    chatSessionStore.resetActiveSession();
    navigation.navigate(ROUTES.CHAT, {qwenPrompt: prompt, qwenRequestId: Date.now(), qwenToolId: 'omni-voice'});
  };

  const back = () => navigation?.canGoBack?.() ? navigation.goBack() : navigation.navigate(ROUTES.CREATE);

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable onPress={back} style={styles.backButton} accessibilityRole="button" accessibilityLabel={isRu ? 'Назад' : 'Back'}>
          <Icon source="chevron-left" size={25} color={theme.colors.onSurface} />
        </Pressable>
        <OndrixLogo width={34} height={34} accessibilityLabel="Ondrix" accessibilityRole="image" />
        <View style={styles.brandCopy}>
          <Text style={styles.brandName}>Ondrix</Text>
          <Text style={styles.topBarCaption}>{isRu ? 'Голосовой режим' : 'Voice mode'}</Text>
        </View>
        <View style={styles.omniBadge}><Icon source="waveform" size={18} color={theme.colors.primary} /></View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Image source={require('../../assets/qwen/omni_entrance.webp')} resizeMode="contain" style={styles.omniImage} />
          <Text accessibilityRole="header" style={styles.title}>{isRu ? 'Говори с Ondrix' : 'Talk to Ondrix'}</Text>
          <Text style={styles.subtitle}>
            {isRu
              ? 'Скажи свою мысль. Ondrix распознает речь прямо на устройстве, а ты сможешь проверить текст перед отправкой.'
              : 'Speak naturally. Ondrix transcribes your voice on-device, and you can review the text before sending.'}
          </Text>
          <View style={styles.localBadge}>
            <Icon source="shield-check-outline" size={15} color={theme.colors.primary} />
            <Text style={styles.localBadgeText}>{isRu ? 'Распознавание выполняется локально' : 'On-device speech recognition'}</Text>
          </View>
        </View>

        {captureStarted && (isRecording || isTranscribing) ? (
          <View style={styles.captureCard}>
            <VoiceRecordingBar onCancel={cancelCapture} onStop={stopCapture} />
            <Text style={styles.captureHint}>
              {isTranscribing
                ? (isRu ? 'Обрабатываем запись на устройстве…' : 'Transcribing on this device…')
                : (isRu ? 'Говори после сигнала. Нажми стоп, когда закончишь.' : 'Speak now. Press stop when you are done.')}
            </Text>
          </View>
        ) : (
          <View style={styles.recordCard}>
            <View style={styles.recordIcon}><Icon source="microphone-outline" size={22} color={theme.colors.primary} /></View>
            <View style={styles.recordCopy}>
              <Text style={styles.recordTitle}>{isRu ? 'Голосовой ввод' : 'Voice input'}</Text>
              <Text style={styles.recordDescription}>
                {asrStore.isSelectedTierReady
                  ? (isRu ? 'Модель распознавания готова.' : 'Speech model is ready.')
                  : (isRu ? 'Встроенная модель Whisper будет подготовлена перед записью.' : 'The bundled Whisper model will be prepared before recording.')}
              </Text>
            </View>
            <MicButton onStart={startCapture} variant="waveform" />
          </View>
        )}

        {asrStore.lastError && (
          <View style={styles.errorCard}>
            <Icon source="alert-circle-outline" size={18} color={theme.colors.error} />
            <Text style={styles.errorText}>
              {isRu ? 'Не удалось завершить запись. Проверь разрешение на микрофон и готовность модели распознавания.' : 'Recording did not complete. Check microphone permission and speech model readiness.'}
            </Text>
          </View>
        )}

        <View style={styles.transcriptSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{isRu ? 'Распознанный текст' : 'Recognized text'}</Text>
            <Text style={styles.optional}>{isRu ? 'Можно исправить' : 'Editable'}</Text>
          </View>
          <TextInput
            value={transcript}
            onChangeText={setTranscript}
            editable={!isRecording && !isTranscribing}
            multiline
            textAlignVertical="top"
            placeholder={isRu ? 'Здесь появится текст твоей речи…' : 'Your speech transcript will appear here…'}
            placeholderTextColor={theme.colors.onSurfaceVariant}
            style={styles.transcriptInput}
            accessibilityLabel={isRu ? 'Распознанный текст' : 'Speech transcript'}
          />
          <View style={styles.transcriptActions}>
            <Pressable onPress={startCapture} style={styles.secondaryButton} accessibilityRole="button" disabled={isRecording || isTranscribing}>
              <Icon source="microphone-plus" size={17} color={theme.colors.onSurface} />
              <Text style={styles.secondaryButtonText}>{isRu ? 'Записать ещё' : 'Record again'}</Text>
            </Pressable>
            <Pressable onPress={() => setTranscript('')} style={styles.clearButton} accessibilityRole="button" disabled={!hasTranscript}>
              <Icon source="delete-outline" size={17} color={theme.colors.onSurfaceVariant} />
            </Pressable>
          </View>
        </View>

        <View style={styles.noteCard}>
          <Icon source="information-outline" size={18} color={theme.colors.primary} />
          <Text style={styles.noteText}>
            {isRu
              ? 'После расшифровки текст откроется в поле сообщения. Ты сам решишь, когда отправить его серверу Ondrix.'
              : 'After transcription, the text opens in the chat composer. You decide when to send it to the Ondrix server.'}
          </Text>
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        {isTranscribing ? (
          <View style={styles.processingButton}>
            <ActivityIndicator size="small" color={theme.colors.onSurface} />
            <Text style={styles.processingText}>{isRu ? 'Распознаём речь…' : 'Transcribing…'}</Text>
          </View>
        ) : (
          <Pressable
            onPress={openChat}
            disabled={!hasTranscript || isRecording}
            style={[styles.primaryButton, (!hasTranscript || isRecording) && styles.primaryButtonDisabled]}
            accessibilityRole="button">
            <Text style={styles.primaryButtonText}>{isRu ? 'Продолжить в чате' : 'Continue in chat'}</Text>
            <Icon source="arrow-up-right" size={19} color={theme.colors.onPrimary} />
          </Pressable>
        )}
        <Text style={styles.footerText}>{isRu ? 'Текст не отправляется автоматически.' : 'Nothing is sent automatically.'}</Text>
      </View>
    </SafeAreaView>
  );
});

const createStyles = (theme: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    root: {flex: 1, backgroundColor: theme.colors.background},
    topBar: {minHeight: 58, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.colors.outlineVariant},
    backButton: {width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: theme.colors.surfaceVariant},
    brandMark: {width: 32, height: 32, borderRadius: 9},
    brandCopy: {flex: 1, minWidth: 0, gap: 1},
    brandName: {color: theme.colors.onSurface, fontSize: 15, fontWeight: '700'},
    topBarCaption: {color: theme.colors.onSurfaceVariant, fontSize: 11},
    omniBadge: {width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: theme.colors.primaryContainer},
    content: {paddingHorizontal: 18, paddingTop: 18, paddingBottom: 22, gap: 17},
    hero: {alignItems: 'center', gap: 9, paddingHorizontal: 10, paddingVertical: 10},
    omniImage: {width: 104, height: 104, marginBottom: 4},
    title: {color: theme.colors.onBackground, fontSize: 25, lineHeight: 31, fontWeight: '700', letterSpacing: -0.5, textAlign: 'center'},
    subtitle: {maxWidth: 340, color: theme.colors.onSurfaceVariant, fontSize: 13, lineHeight: 19, textAlign: 'center'},
    localBadge: {minHeight: 30, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 11, borderRadius: 15, backgroundColor: theme.colors.primaryContainer},
    localBadgeText: {color: theme.colors.primary, fontSize: 11, fontWeight: '600'},
    recordCard: {minHeight: 82, flexDirection: 'row', alignItems: 'center', gap: 11, padding: 13, borderRadius: 18, backgroundColor: theme.colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant},
    recordIcon: {width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: theme.colors.primaryContainer},
    recordCopy: {flex: 1, minWidth: 0, gap: 4},
    recordTitle: {color: theme.colors.onSurface, fontSize: 14, fontWeight: '700'},
    recordDescription: {color: theme.colors.onSurfaceVariant, fontSize: 11, lineHeight: 16},
    captureCard: {padding: 13, borderRadius: 18, backgroundColor: theme.colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant, gap: 8},
    captureHint: {color: theme.colors.onSurfaceVariant, fontSize: 11, lineHeight: 16, textAlign: 'center'},
    errorCard: {flexDirection: 'row', alignItems: 'flex-start', gap: 9, padding: 12, borderRadius: 15, backgroundColor: theme.colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.error},
    errorText: {flex: 1, color: theme.colors.error, fontSize: 11, lineHeight: 16},
    transcriptSection: {gap: 9},
    sectionHeader: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8},
    sectionTitle: {color: theme.colors.onSurface, fontSize: 15, fontWeight: '700'},
    optional: {color: theme.colors.onSurfaceVariant, fontSize: 11},
    transcriptInput: {minHeight: 124, maxHeight: 220, padding: 14, borderRadius: 17, backgroundColor: theme.colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant, color: theme.colors.onSurface, fontSize: 14, lineHeight: 21},
    transcriptActions: {flexDirection: 'row', alignItems: 'center', gap: 8},
    secondaryButton: {minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 12, borderRadius: 18, backgroundColor: theme.colors.surfaceVariant},
    secondaryButtonText: {color: theme.colors.onSurface, fontSize: 11, fontWeight: '600'},
    clearButton: {width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: theme.colors.surfaceVariant},
    noteCard: {flexDirection: 'row', alignItems: 'flex-start', gap: 9, padding: 12, borderRadius: 15, backgroundColor: theme.colors.surfaceVariant},
    noteText: {flex: 1, color: theme.colors.onSurfaceVariant, fontSize: 11, lineHeight: 17},
    bottomBar: {paddingHorizontal: 18, paddingTop: 10, paddingBottom: 8, gap: 7, backgroundColor: theme.colors.background, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.colors.outlineVariant},
    primaryButton: {minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, borderRadius: 17, backgroundColor: theme.colors.primary},
    primaryButtonDisabled: {opacity: 0.4},
    primaryButtonText: {color: theme.colors.onPrimary, fontSize: 14, fontWeight: '700'},
    processingButton: {minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, borderRadius: 17, backgroundColor: theme.colors.surfaceVariant},
    processingText: {color: theme.colors.onSurface, fontSize: 14, fontWeight: '700'},
    footerText: {color: theme.colors.onSurfaceVariant, fontSize: 10, textAlign: 'center'},
  });
