import * as React from 'react';
import {
  TextInput,
  type TextInputInstance,
  TextInputProps,
  View,
  Animated,
  Easing,
  Alert,
  ScrollView,
  Image,
  Dimensions,
  useWindowDimensions,
} from 'react-native';
import {launchImageLibrary} from 'react-native-image-picker';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import * as RNFS from '@dr.pogodin/react-native-fs';
import {pick, keepLocalCopy} from '@react-native-documents/picker';
import {extractTextFromImage, extractTextFromPdf} from '../../services/ocr';
import {initializeSoRa} from '../../services/soRa';
import {persistChatImage} from '../../utils/chatImageUri';

import {observer} from 'mobx-react';
import {Icon, IconButton, Text} from 'react-native-paper';

import {hasVideoCapability} from '../../utils/pal-capabilities';

import {
  VideoRecorderIcon,
  PlusIcon,
} from '../../assets/icons';

import {useTheme, useVoiceCapture} from '../../hooks';

import {createStyles} from './styles';
import {MotionTouchableOpacity as TouchableOpacity} from '../ui/primitives/MotionTouchableOpacity';
import {motion} from '../../theme/tokens';
import {ChatCameraSheet} from '../ChatCameraSheet';

import {
  asrStore,
  chatSessionStore,
  modelStore,
  palStore,
  serverStore,
  uiStore,
} from '../../store';

import {MessageType, ModelOrigin} from '../../utils/types';
import {L10nContext, UserContext} from '../../utils';
import {t} from '../../locales';

import {SendButton} from '../SendButton/SendButton';
import {StopButton} from '../StopButton/StopButton';
import {Menu} from '../Menu/Menu';
import {MicButton} from '../MicButton/MicButton';
import {VoiceRecordingBar} from '../VoiceRecordingBar/VoiceRecordingBar';

export interface ChatInputTopLevelProps {
  /** Whether the AI is currently streaming tokens */
  isStreaming?: boolean;
  /** Will be called on {@link SendButton} tap. Has {@link MessageType.PartialText} which can
   * be transformed to {@link MessageType.Text} and added to the messages list. */
  onSendPress: (message: MessageType.PartialText) => void;
  onStopPress?: () => void;
  onCancelEdit?: () => void;
  isStopVisible?: boolean;
  /** Controls the visibility behavior of the {@link SendButton} based on the
   * `TextInput` state. Defaults to `editing`. */
  sendButtonVisibilityMode?: 'always' | 'editing';
  textInputProps?: TextInputProps;
  inputBackgroundColor?: string;
  /** External control for selected images (for edit mode) */
  defaultImages?: string[];
  onDefaultImagesChange?: (images: string[]) => void;

  /** Camera-specific props */
  isCameraActive?: boolean;
  onStartCamera?: () => void;
  /** For camera input, allows direct editing of the prompt text */
  promptText?: string;
  onPromptTextChange?: (text: string) => void;
  /** Whether to show the image upload button */
  showImageUpload?: boolean;
  /** Whether to show the thinking toggle button */
  showThinkingToggle?: boolean;
  /** Whether thinking mode is currently enabled */
  isThinkingEnabled?: boolean;
  /** Callback when thinking toggle is pressed */
  onThinkingToggle?: (enabled: boolean) => void;
  /** Append a voice transcript to the composer (never auto-sent). */
  appendTranscript?: (text: string) => void;
  /** Whether the model supports graded reasoning effort (axis 2) */
  supportsEffort?: boolean;
  /** The graded effort value set, e.g. ['low','medium','high'] */
  effortValues?: string[];
  /** Currently selected reasoning effort (when graded) */
  reasoningEffort?: string;
  /** Callback to cycle the graded effort state (off -> values -> off) */
  onEffortCycle?: () => void;
}

export interface ChatInputAdditionalProps {
  /** Camera-specific props */
  isCameraActive?: boolean;
  onStartCamera?: () => void;
  /** For camera input, allows direct editing of the prompt text */
  promptText?: string;
  onPromptTextChange?: (text: string) => void;
  /** Whether to show the image upload button */
  showImageUpload?: boolean;
  /** Whether to show the thinking toggle button */
  showThinkingToggle?: boolean;
  /** Whether thinking mode is currently enabled */
  isThinkingEnabled?: boolean;
  /** Callback when thinking toggle is pressed */
  onThinkingToggle?: (enabled: boolean) => void;
  /** Whether the model supports graded reasoning effort (axis 2) */
  supportsEffort?: boolean;
  /** The graded effort value set, e.g. ['low','medium','high'] */
  effortValues?: string[];
  /** Currently selected reasoning effort (when graded) */
  reasoningEffort?: string;
  /** Callback to cycle the graded effort state (off -> values -> off) */
  onEffortCycle?: () => void;
}

export type ChatInputProps = ChatInputTopLevelProps & ChatInputAdditionalProps;

const hapticOptions = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

/** Bottom bar input component with a text input, attachment and
 * send buttons inside. By default hides send button when text input is empty. */
export const ChatInput = observer(
  ({
    isStreaming = false,
    onSendPress,
    onStopPress,
    onCancelEdit,
    isStopVisible,
    sendButtonVisibilityMode,
    textInputProps,
    isCameraActive = false,
    onStartCamera,
    promptText,
    onPromptTextChange,
    showImageUpload = false,
    defaultImages,
    onDefaultImagesChange,
    showThinkingToggle = false,
    isThinkingEnabled = false,
    onThinkingToggle,
    appendTranscript,
    supportsEffort = false,
    effortValues = [],
    reasoningEffort,
    onEffortCycle,
  }: ChatInputProps) => {
    const l10n = React.useContext(L10nContext);
    const theme = useTheme();
    // Android adjustResize reduces the app window when the keyboard opens.
    // Use the physical screen height as the stable composer ceiling, while
    // retaining the window hook so orientation changes trigger a re-render.
    const {height: windowHeight} = useWindowDimensions();
    const screenHeight = Dimensions.get('screen').height;
    const stableLayoutHeight = Math.max(windowHeight, screenHeight);
    const maxInputHeight = Math.round(
      Math.max(168, Math.min(320, stableLayoutHeight * 0.38)),
    );
    const user = React.useContext(UserContext);
    const inputRef = React.useRef<TextInputInstance>(null);
    // iOS keeps the old height when only `value` is cleared: react/react-native#56291
    const clearNativeText = () => inputRef.current?.clear();
    const editBarHeight = React.useRef(new Animated.Value(0)).current;
    const previousEditModeRef = React.useRef(chatSessionStore.isEditMode);
    const cancelEditCallbackHandledRef = React.useRef(false);
    const sendLockTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
    const modelWarningTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

    React.useEffect(() => () => {
      if (sendLockTimerRef.current) clearTimeout(sendLockTimerRef.current);
      if (modelWarningTimerRef.current) clearTimeout(modelWarningTimerRef.current);
    }, []);
    const activePalId = chatSessionStore.activePalId;
    const currentActivePal = palStore.pals.find(pal => pal.id === activePalId);

    const voiceCapture = useVoiceCapture({
      onTranscript: appendTranscript ?? (() => {}),
    });
    const isVoiceCaptureActive =
      asrStore.captureState === 'recording' ||
      asrStore.captureState === 'transcribing';

    const hasActiveModel = !!modelStore.activeModelId;

    // Use `defaultValue` if provided. Track content height so multiline
    // drafts expand naturally rather than remaining a fixed one-line field.
    const [text, setText] = React.useState(textInputProps?.defaultValue ?? '');
    const initialComposerText = textInputProps?.value ?? textInputProps?.defaultValue ?? '';
    const initialComposerLines = initialComposerText.split('\n').length;
    const [inputContentHeight, setInputContentHeight] = React.useState(
      initialComposerText.length > 0 && initialComposerLines > 1
        ? Math.min(maxInputHeight, initialComposerLines * 22 + 16)
        : 40,
    );
    const measuredInputHeight = Math.max(
      40,
      Math.min(maxInputHeight, inputContentHeight),
    );
    // Track which exact draft the hidden text mirror has measured. Invalidate
    // it after every edit so the initial empty layout cannot disable native
    // content-size updates for every later draft.
    const measuredTextValueRef = React.useRef<string | null>(null);
    // State for selected images - use external control when provided
    const [internalSelectedImages, setInternalSelectedImages] = React.useState<
      string[]
    >([]);
    const selectedImages = defaultImages ?? internalSelectedImages;
    const setSelectedImages =
      onDefaultImagesChange ?? setInternalSelectedImages;
    // State for image upload menu
    const [showImageUploadMenu, setShowImageUploadMenu] = React.useState(false);
    const [showCameraSheet, setShowCameraSheet] = React.useState(false);
    // State for showing "model not loaded" helper text
    const [showModelWarning, setShowModelWarning] = React.useState(false);
    const isEditMode = chatSessionStore.isEditMode;
    const isStopping = chatSessionStore.isStopping;

    const styles = createStyles({theme, isEditMode, maxInputHeight});

    React.useEffect(() => {
      if (!showCameraSheet) {
        return;
      }
      modelStore.disableAutoRelease('camera-photo');
      return () => modelStore.enableAutoRelease('camera-photo');
    }, [showCameraSheet]);

    // For camera input, use promptText if provided
    const isVideoCapable =
      currentActivePal && hasVideoCapability(currentActivePal);
    const value =
      isVideoCapable && promptText !== undefined
        ? promptText
        : (textInputProps?.value ?? text);
    const previousValueRef = React.useRef(value);
    const latestValueRef = React.useRef(value);
    latestValueRef.current = value;

    // Parent-controlled drafts can be cleared without firing TextInput's
    // onChangeText callback. Reset the measured height on that transition so
    // an old multi-line draft does not leave a permanently tall composer.
    React.useEffect(() => {
      const previousValue = previousValueRef.current;
      if (previousValue !== value) {
        measuredTextValueRef.current = null;
      }
      if (value.length === 0) {
        setInputContentHeight(40);
      } else if (previousValue.length === 0 && value.includes('\n')) {
        const lineEstimate = Math.min(
          maxInputHeight,
          value.split('\n').length * 22 + 16,
        );
        setInputContentHeight(current => Math.max(current, lineEstimate));
      }
      previousValueRef.current = value;
    }, [value, maxInputHeight]);

    React.useEffect(() => {
      if (isEditMode) {
        // Use the same entrance curve as menus and sheets.
        Animated.timing(editBarHeight, {
          toValue: 28,
          duration: motion.surface.enter,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        }).start();
        // Focus input
        inputRef.current?.focus();
      } else {
        Animated.timing(editBarHeight, {
          toValue: 0,
          duration: motion.surface.exit,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: false,
        }).start();
        if (previousEditModeRef.current) {
          if (cancelEditCallbackHandledRef.current) {
            cancelEditCallbackHandledRef.current = false;
          } else {
            onCancelEdit?.();
          }
        }
      }
      previousEditModeRef.current = isEditMode;
    }, [isEditMode, editBarHeight, onCancelEdit]);

    const handleMeasuredTextLayout = (event: {
      nativeEvent: {lines?: Array<{y: number; height: number}>};
    }) => {
      const lines = event.nativeEvent.lines ?? [];
      if (lines.length === 0 || latestValueRef.current !== value) {
        // Ignore an asynchronous native layout event belonging to an older
        // draft; it must never mark the new value as measured or resize it.
        return;
      }
      measuredTextValueRef.current = value;

      // TextInput's Android contentSize callback can lag behind the current
      // controlled value (especially while typing or pasting). A matching
      // invisible Text layout gives us the actual wrapped line count at the
      // same available width, so ordinary word wrapping is measured too.
      const lastLine = lines[lines.length - 1];
      const measuredHeight = Math.ceil(lastLine.y + lastLine.height + 16);
      const nextHeight = Math.max(
        40,
        Math.min(maxInputHeight, measuredHeight),
      );
      setInputContentHeight(current =>
        Math.abs(current - nextHeight) > 1 ? nextHeight : current,
      );
    };

    const handleChangeText = (newText: string) => {
      measuredTextValueRef.current = null;
      // Shrink immediately on clear. For explicit newlines, provide a safe
      // floor while the native Text and TextInput layout callbacks catch up.
      if (newText.length === 0) {
        setInputContentHeight(40);
      } else if (newText.includes('\n')) {
        const explicitLines = newText.split('\n').length;
        const explicitHeight = Math.min(
          maxInputHeight,
          explicitLines * 22 + 16,
        );
        setInputContentHeight(current => Math.max(current, explicitHeight));
      }
      if (isVideoCapable && onPromptTextChange) {
        onPromptTextChange(newText);
      } else {
        setText(newText);
        textInputProps?.onChangeText?.(newText);
      }
    };

    // Keep extracted attachment text in sync with ChatView's controlled composer.
    const appendToComposer = (content: string) => {
      const current = value.trim();
      handleChangeText(current ? current + '\n\n' + content : content);
    };

    // The text is cleared asynchronously, so a fast double tap could send the
    // same message twice. This lock ignores repeat taps for a short window.
    const sendLockRef = React.useRef(false);
    const handleSend = () => {
      const trimmedValue = value.trim();
      const hasPendingImages = selectedImages.length > 0;
      if (trimmedValue || hasPendingImages) {
        if (sendLockRef.current) {
          return;
        }
        sendLockRef.current = true;
        if (sendLockTimerRef.current) clearTimeout(sendLockTimerRef.current);
        sendLockTimerRef.current = setTimeout(() => {
          sendLockRef.current = false;
          sendLockTimerRef.current = null;
        }, 600);

        // Check if model is loaded before sending
        // Read the observable at press time so a just-completed cloud reconnect
        // is not blocked by a stale render closure from the offline warning state.
        if (!modelStore.activeModelId) {
          // Trigger haptic feedback to indicate the action is blocked
          ReactNativeHapticFeedback.trigger(
            'notificationWarning',
            hapticOptions,
          );
          // Show warning helper text
          setShowModelWarning(true);
          // Retry discovery when the user explicitly attempts to send while
          // the cloud model is unavailable. Keep the draft intact; after a
          // successful reconnect the user can send it with the same button.
          void initializeSoRa().catch(error => {
            console.warn('[SoRa] Reconnection from composer failed:', error);
          });
          // Auto-hide after 3 seconds
          if (modelWarningTimerRef.current) clearTimeout(modelWarningTimerRef.current);
          modelWarningTimerRef.current = setTimeout(() => {
            setShowModelWarning(false);
            modelWarningTimerRef.current = null;
          }, 3000);
          // A blocked send is not a send attempt: release the duplicate-tap
          // guard immediately so retrying after reconnect is never throttled.
          if (sendLockTimerRef.current) {
            clearTimeout(sendLockTimerRef.current);
            sendLockTimerRef.current = null;
          }
          sendLockRef.current = false;
          return;
        }

        clearNativeText();
        // Include imageUris in the message object
        onSendPress({
          text: trimmedValue,
          type: 'text',
          imageUris: selectedImages.length > 0 ? selectedImages : undefined,
        });
        setText('');
        setInputContentHeight(40);
        // Clear selected images after sending
        setSelectedImages([]);
      }
    };

    // Handle plus button press to show image upload menu
    const handlePlusButtonPress = () => {
      setShowImageUploadMenu(true);
    };

    const appendExtractedImageText = async (uris: string[]) => {
      const extracted: string[] = [];
      try {
        for (let index = 0; index < uris.length; index += 1) {
          const recognized = (await extractTextFromImage(uris[index])).trim();
          if (recognized) {
            extracted.push(`Фото ${index + 1}:\n${recognized}`);
          }
        }
      } catch (error) {
        console.warn('[SoRa] Image text extraction failed:', error);
        Alert.alert(
          uiStore.language === 'ru' ? 'Не удалось прочитать изображение' : 'Could not read the image',
          uiStore.language === 'ru'
            ? 'Попробуйте другое фото или отправьте изображение напрямую.'
            : 'Try another photo or attach the image directly.',
        );
        return;
      }

      if (extracted.length === 0) {
        Alert.alert(
          uiStore.language === 'ru' ? 'Текст не найден' : 'No text found',
          uiStore.language === 'ru'
            ? 'На изображении не удалось распознать текст.'
            : 'No readable text was found in the image.',
        );
        return;
      }

      appendToComposer(
        `[Текст с изображений]\n${extracted.join('\n\n')}\n[/Текст с изображений]`,
      );
    };

    const handleTakePhoto = () => {
      if (selectedImages.length >= 3) {
        Alert.alert(
          uiStore.language === 'ru' ? 'Лимит вложений' : 'Attachment limit',
          uiStore.language === 'ru'
            ? 'Можно прикрепить не более трёх изображений к одному сообщению.'
            : 'You can attach up to three images to one message.',
        );
        setShowImageUploadMenu(false);
        return;
      }
      setShowImageUploadMenu(false);
      setShowCameraSheet(true);
    };

    const handleCameraCapture = async (uri: string) => {
      const persistentUri = await persistChatImage(uri, 'camera.jpg');
      if (
        modelStore.activeModelCaps?.visionActive ||
        modelStore.activeModel?.origin === ModelOrigin.REMOTE
      ) {
        setSelectedImages([...selectedImages, persistentUri]);
      } else {
        await appendExtractedImageText([persistentUri]);
      }
    };

    // Handle selecting images from the gallery
    const handleSelectImages = async () => {
      if (selectedImages.length >= 3) {
        Alert.alert(
          uiStore.language === 'ru' ? 'Лимит вложений' : 'Attachment limit',
          uiStore.language === 'ru'
            ? 'Можно прикрепить не более трёх изображений к одному сообщению.'
            : 'You can attach up to three images to one message.',
        );
        setShowImageUploadMenu(false);
        return;
      }
      try {
        // Disable auto-release during gallery operation
        // this is only needed on Android.
        modelStore.disableAutoRelease('image-gallery');

        const result = await launchImageLibrary({
          mediaType: 'photo',
          selectionLimit: 3 - selectedImages.length,
          maxWidth: 1600,
          maxHeight: 1600,
          quality: 0.7,
        });

        if (result.assets && result.assets.length > 0) {
          // Copy picker/provider URIs one at a time into persistent app
          // storage. This also keeps peak memory low on budget Android phones.
          const newUris: string[] = [];
          for (const asset of result.assets) {
            if (asset.uri) {
              newUris.push(await persistChatImage(asset.uri, asset.fileName));
            }
          }

          if (newUris.length > 0) {
            if (
              modelStore.activeModelCaps?.visionActive ||
              modelStore.activeModel?.origin === ModelOrigin.REMOTE
            ) {
              setSelectedImages([...selectedImages, ...newUris]);
            } else {
              await appendExtractedImageText(newUris);
            }
          }
        }
        setShowImageUploadMenu(false);
      } catch (error) {
        console.error('Error selecting images:', error);
        Alert.alert(
          l10n.errors.galleryErrorTitle,
          l10n.errors.galleryErrorMessage,
        );
      } finally {
        // Re-enable auto-release after gallery operation
        modelStore.enableAutoRelease('image-gallery');
      }
    };

    // Import text-based documents into the composer so the local model
    // receives their actual contents, not only a filename or a file URI.
    const handleSelectTextFile = async () => {
      try {
        setShowImageUploadMenu(false);
        const [picked] = await pick();
        if (!picked) {
          return;
        }
        const fileName = picked.name ?? 'attachment.txt';
        const extension = fileName.split('.').pop()?.toLowerCase() ?? '';
        const supportedExtensions = new Set([
          'txt', 'md', 'markdown', 'csv', 'json', 'xml', 'html', 'log',
          'yaml', 'yml', 'js', 'ts', 'tsx', 'jsx', 'py', 'java', 'kt',
          'c', 'cpp', 'h', 'hpp', 'sql', 'ini', 'toml', 'pdf',
        ]);
        if (!supportedExtensions.has(extension)) {
          Alert.alert(
            uiStore.language === 'ru' ? 'Формат не поддерживается' : 'Unsupported file',
            uiStore.language === 'ru'
              ? 'Можно прикреплять текстовые файлы, исходный код и PDF.'
              : 'Attach text files, source code, or PDF documents.',
          );
          return;
        }

        const [copy] = await keepLocalCopy({
          files: [{uri: picked.uri, fileName}],
          destination: 'cachesDirectory',
        });
        if (copy.status !== 'success') {
          throw new Error(copy.copyError);
        }

        const localPath = decodeURIComponent(copy.localUri.replace(/^file:\/\//, ''));
        const stat = await RNFS.stat(localPath);
        const isPdf = extension === 'pdf';
        const maxBytes = isPdf ? 20_000_000 : 1_500_000;
        if (Number(stat.size) > maxBytes) {
          throw new Error('ATTACHMENT_TOO_LARGE');
        }

        const contents = isPdf
          ? await extractTextFromPdf(copy.localUri)
          : await RNFS.readFile(localPath, 'utf8');
        if (!contents.trim()) {
          throw new Error('ATTACHMENT_EMPTY');
        }
        if (!isPdf && contents.includes('\u0000')) {
          throw new Error('ATTACHMENT_NOT_TEXT');
        }
        const maxChars = 40_000;
        const excerpt = contents.slice(0, maxChars);
        const truncated = contents.length > maxChars;
        const block = [
          `[Файл: ${fileName}]`,
          excerpt,
          truncated ? '[Текст обрезан: превышен лимит 40 000 символов.]' : '',
          '[/Файл]',
        ].filter(Boolean).join('\n');

        appendToComposer(block);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (/cancel/i.test(message)) {
          return;
        }
        Alert.alert(
          uiStore.language === 'ru' ? 'Не удалось прочитать файл' : 'Could not read file',
          uiStore.language === 'ru'
            ? message === 'ATTACHMENT_TOO_LARGE'
              ? 'Для PDF максимум 20 МБ, для текстовых файлов — 1,5 МБ.'
              : message === 'ATTACHMENT_EMPTY' ? 'Не удалось извлечь текст из документа.' : 'Выберите текстовый файл или PDF.'
            : message === 'ATTACHMENT_TOO_LARGE'
              ? 'PDF maximum is 20 MB; text files maximum is 1.5 MB.'
              : message === 'ATTACHMENT_EMPTY' ? 'No text could be extracted from this document.' : 'Choose a text file or PDF.',
        );
      }
    };

    // Remove an image from the selection
    const handleRemoveImage = (index: number) => {
      const newImages = [...selectedImages];
      newImages.splice(index, 1);
      setSelectedImages(newImages);
    };

    const handleCancel = () => {
      clearNativeText();
      setText('');
      setInputContentHeight(40);
      if (onCancelEdit) {
        cancelEditCallbackHandledRef.current = true;
        onCancelEdit();
      } else {
        chatSessionStore.exitEditMode();
      }
    };

    const isSendButtonVisible =
      !isStreaming &&
      !isStopVisible &&
      user &&
      !isVideoCapable && // Hide send button for video-capable pals
      (sendButtonVisibilityMode === 'always' ||
        value.trim().length > 0 ||
        selectedImages.length > 0);
    const isSendButtonEnabled =
      (value.trim().length > 0 || selectedImages.length > 0) &&
      hasActiveModel &&
      !isStopping;
    const sendButtonOpacity = isSendButtonEnabled ? 1 : 0.4;

    // Preset colors are not theme-aware; keep composer text accessible in both themes.
    const onSurfaceColor = theme.colors.onSurface;
    const onSurfaceColorVariant = onSurfaceColor + '55'; // for disabled state or placeholder text
    // // Plus button state
    const isPlusButtonEnabled = !isStreaming || showThinkingToggle;
    const plusColor = theme.colors.primary;

    // Localize the current graded-effort tier through the same table the
    // model-settings chips use; fall back to the raw token for an unlisted one.
    const effortLevelLabels = l10n.components.modelSettingsSheet.effortLevels;
    const localizedEffort =
      reasoningEffort && reasoningEffort in effortLevelLabels
        ? effortLevelLabels[reasoningEffort as keyof typeof effortLevelLabels]
        : reasoningEffort;
    const promptLabelHeight = isVideoCapable ? 22 : 0;
    const composerInputAreaHeight = measuredInputHeight + promptLabelHeight;
    const composerRowHeight = Math.max(66, composerInputAreaHeight + 18);

    const thinkingToggleLabels = l10n.components.chatInput.thinkingToggle;
    const thinkingMenuLabel =
      supportsEffort && effortValues.length > 0
        ? isThinkingEnabled
          ? t(thinkingToggleLabels.cycleEffort, {
              level:
                localizedEffort ??
                effortLevelLabels[
                  effortValues[0] as keyof typeof effortLevelLabels
                ] ??
                effortValues[0],
            })
          : thinkingToggleLabels.thinkText
        : isThinkingEnabled
          ? thinkingToggleLabels.disableThinking
          : thinkingToggleLabels.enableThinking;

    const handleThinkingMenuPress = () => {
      if (supportsEffort && effortValues.length > 0) {
        onEffortCycle?.();
      } else {
        onThinkingToggle?.(!isThinkingEnabled);
      }
      setShowImageUploadMenu(false);
    };

    const connectionNotice =
      serverStore.error
        ? uiStore.language === 'ru'
          ? 'Нет соединения с Ondrix. Проверьте интернет.'
          : 'Ondrix is offline. Check your internet connection.'
        : uiStore.language === 'ru'
          ? 'Подключаем Ondrix…'
          : 'Connecting to Ondrix…';

    return (
      <>
        <View style={styles.container}>
        <View style={styles.inputContainer}>
          {/* Edit Bar (when in edit mode) */}
          {isEditMode && (
            <Animated.View
              style={[
                styles.editBar,
                {
                  height: editBarHeight,
                },
              ]}>
              <Text variant="labelSmall" style={styles.editBarText}>
                Editing message
              </Text>
              <IconButton
                icon="close"
                size={16}
                onPress={handleCancel}
                style={styles.editBarButton}
                iconColor={theme.colors.onSurfaceVariant}
              />
            </Animated.View>
          )}

          {/* Image Preview Section */}
          {selectedImages.length > 0 && (
            <View
              style={[
                styles.imagePreviewContainer,
                isEditMode && styles.imagePreviewContainerEditMode,
              ]}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.imageScrollContent}>
                {selectedImages.map((uri, index) => (
                  <View key={`${uri}-${index}`} style={styles.imageContainer}>
                    <Image
                      source={{uri}}
                      style={styles.previewImage}
                      accessibilityLabel={`Image preview ${index + 1} of ${
                        selectedImages.length
                      }`}
                    />
                    <IconButton
                      icon="close-circle"
                      size={20}
                      iconColor={theme.colors.error}
                      style={styles.removeImageButton}
                      onPress={() => handleRemoveImage(index)}
                      accessibilityLabel={`Remove image ${index + 1}`}
                    />
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Compact single-surface composer row */}
          {isVoiceCaptureActive ? (
            <View style={styles.voiceRecordingWrapper}>
              <VoiceRecordingBar
                onCancel={voiceCapture.cancel}
                onStop={voiceCapture.stop}
              />
            </View>
          ) : (
            <View
              testID="composer-row"
              style={[
                styles.composerRow,
                isEditMode && styles.composerRowEditing,
                {height: composerRowHeight},
              ]}>
              {/* Attachments and reasoning stay in the plus menu. */}
              <View style={styles.leftControls}>
                {(showImageUpload || showThinkingToggle) && !isVideoCapable && (
                  <Menu
                    visible={showImageUploadMenu}
                    onDismiss={() => setShowImageUploadMenu(false)}
                    anchorPosition="top"
                    anchor={
                      <TouchableOpacity
                        testID="composer-attachment-button"
                        style={styles.plusButton}
                        disabled={!isPlusButtonEnabled}
                        onPress={
                          isPlusButtonEnabled ? handlePlusButtonPress : () => {}
                        }
                        accessibilityLabel={
                          uiStore.language === 'ru'
                            ? 'Добавить вложение'
                            : 'Add attachment'
                        }
                        accessibilityRole="button">
                        <PlusIcon width={25} height={25} stroke={plusColor} />
                      </TouchableOpacity>
                    }>
                    {showImageUpload && (
                      <>
                        <Menu.Item
                          label={l10n.camera?.takePhoto || 'Camera'}
                          leadingIcon={() => (
                            <Icon
                              source="camera"
                              size={20}
                              color={theme.colors.onSurfaceVariant}
                            />
                          )}
                          disabled={isStreaming}
                          onPress={handleTakePhoto}
                          testID="composer-attach-camera"
                        />
                        <Menu.Item
                          label={l10n.common?.gallery || 'Gallery'}
                          leadingIcon={() => (
                            <Icon
                              source="image"
                              size={20}
                              color={theme.colors.onSurfaceVariant}
                            />
                          )}
                          disabled={isStreaming}
                          onPress={handleSelectImages}
                          testID="composer-attach-gallery"
                        />
                        <Menu.Item
                          label={
                            uiStore.language === 'ru'
                              ? 'Выбрать файл'
                              : 'Choose file'
                          }
                          leadingIcon={() => (
                            <Icon
                              source="file-document-outline"
                              size={20}
                              color={theme.colors.onSurfaceVariant}
                            />
                          )}
                          disabled={isStreaming}
                          onPress={handleSelectTextFile}
                          testID="composer-attach-file"
                        />
                      </>
                    )}
                    {showImageUpload && showThinkingToggle && <Menu.Separator />}
                    {showThinkingToggle && (
                      <Menu.Item
                        label={thinkingMenuLabel}
                        testID="thinking-toggle"
                        icon="atom"
                        onPress={handleThinkingMenuPress}
                      />
                    )}
                  </Menu>
                )}
              </View>

              {/* Message field expands vertically only when the user types. */}
              <View
                testID="composer-input-area"
                style={[
                  styles.textInputArea,
                  {
                    height: composerInputAreaHeight,
                    maxHeight: composerInputAreaHeight,
                  },
                ]}>
                {isVideoCapable && (
                  <Text
                    variant="labelSmall"
                    style={[styles.promptLabel, {color: onSurfaceColorVariant}]}>
                    {l10n.assistantPrompt.prompt}:
                  </Text>
                )}
                <TextInput
                  ref={inputRef}
                  multiline
                  placeholder={
                    isVideoCapable
                      ? l10n.video.promptPlaceholder
                      : l10n.components.chatInput.inputPlaceholder
                  }
                  placeholderTextColor={onSurfaceColorVariant}
                  underlineColorAndroid="transparent"
                  {...textInputProps}
                  style={[
                    styles.input,
                    textInputProps?.style,
                    {color: onSurfaceColor},
                    isVideoCapable && styles.inputWithLabel,
                    {height: measuredInputHeight},
                  ]}
                  onChangeText={handleChangeText}
                  onContentSizeChange={event => {
                    if (measuredTextValueRef.current !== value) {
                      // Use the native event as an initial fallback only.
                      // Once the mirror has measured current wrapping, late
                      // Android contentSize events must not shrink or jump it.
                      const nativeHeight = Math.ceil(
                        event.nativeEvent.contentSize.height + 16,
                      );
                      const explicitLineHeight = value.includes('\n')
                        ? Math.min(
                            maxInputHeight,
                            value.split('\n').length * 22 + 16,
                          )
                        : 40;
                      const nextHeight = Math.max(
                        40,
                        Math.min(
                          maxInputHeight,
                          Math.max(nativeHeight, explicitLineHeight),
                        ),
                      );
                      setInputContentHeight(current =>
                        Math.abs(current - nextHeight) > 1
                          ? nextHeight
                          : current,
                      );
                    }
                    textInputProps?.onContentSizeChange?.(event);
                  }}
                  scrollEnabled={measuredInputHeight >= maxInputHeight}
                  value={value}
                  editable={
                    isVideoCapable
                      ? !isStreaming && !isCameraActive
                      : textInputProps?.editable !== false
                  }
                  testID="chat-input"
                  accessibilityLabel="Message input"
                />
                {/* Mirrors React Native text wrapping to avoid stale Android
                    contentSize values clipping long, automatically wrapped text. */}
                <Text
                  testID="chat-input-measurement"
                  accessible={false}
                  importantForAccessibility="no"
                  pointerEvents="none"
                  onTextLayout={handleMeasuredTextLayout}
                  style={[
                    styles.input,
                    textInputProps?.style,
                    {
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: isVideoCapable ? 22 : 0,
                      height: undefined,
                      minHeight: undefined,
                      maxHeight: undefined,
                      flex: undefined,
                      opacity: 0,
                      color: 'transparent',
                      zIndex: -1,
                    },
                  ]}>
                  {value.length > 0 ? value : ' '}
                </Text>
              </View>

              {/* Voice input and Send / Stop actions */}
              <View style={styles.rightControls}>
                {showModelWarning && !hasActiveModel && (
                  <View style={styles.helperTextContainer}>
                    <Text variant="bodySmall" style={styles.helperText}>
                      {connectionNotice}
                    </Text>
                  </View>
                )}
                {appendTranscript && !isStopVisible && (
                  <MicButton
                    onStart={voiceCapture.start}
                    variant="waveform"
                    style={styles.micBeforeSend}
                  />
                )}
                {isStopVisible ? (
                  <StopButton color={onSurfaceColor} onPress={onStopPress} />
                ) : isVideoCapable && !isCameraActive ? (
                  <TouchableOpacity
                    style={[
                      styles.compactVideoButton,
                      {backgroundColor: onSurfaceColor},
                    ]}
                    onPress={onStartCamera}
                    accessibilityLabel="Start video analysis"
                    accessibilityRole="button">
                    <VideoRecorderIcon
                      width={16}
                      height={16}
                      stroke="white"
                      strokeWidth={2}
                    />
                    <Text style={styles.compactButtonText}>
                      {l10n.video.startCamera}
                    </Text>
                  </TouchableOpacity>
                ) : (
                  isSendButtonVisible && (
                    <View
                      style={{opacity: sendButtonOpacity}}
                      pointerEvents="box-none">
                      <SendButton
                        color={theme.colors.onPrimary}
                        onPress={handleSend}
                        touchableOpacityProps={{
                          disabled: isStopping,
                          accessibilityState: {disabled: isStopping},
                        }}
                      />
                    </View>
                  )
                )}
              </View>
            </View>
          )}
        </View>
      </View>
        <ChatCameraSheet
          isVisible={showCameraSheet}
          onClose={() => setShowCameraSheet(false)}
          onCapture={handleCameraCapture}
        />
      </>
    );
  },
);
