import * as React from 'react';
import {
  TextInput,
  type TextInputInstance,
  TextInputProps,
  View,
  Animated,
  TouchableOpacity,
  Alert,
  ScrollView,
  Image,
} from 'react-native';
import {launchCamera, launchImageLibrary} from 'react-native-image-picker';
import {useCameraPermission} from 'react-native-vision-camera';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import * as RNFS from '@dr.pogodin/react-native-fs';
import {pick, keepLocalCopy} from '@react-native-documents/picker';
import {extractTextFromImage, extractTextFromPdf} from '../../services/ocr';
import {persistChatImage} from '../../utils/chatImageUri';

import {observer} from 'mobx-react';
import {IconButton, Text} from 'react-native-paper';

import {hasVideoCapability} from '../../utils/pal-capabilities';

import {
  VideoRecorderIcon,
  PlusIcon,
  AtomIcon,
} from '../../assets/icons';

import {useTheme, useVoiceCapture} from '../../hooks';

import {createStyles} from './styles';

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

import {
  SendButton,
  StopButton,
  Menu,
  MicButton,
  VoiceRecordingBar,
} from '..';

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
    inputBackgroundColor,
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
    const user = React.useContext(UserContext);
    const inputRef = React.useRef<TextInputInstance>(null);
    // iOS keeps the old height when only `value` is cleared: react/react-native#56291
    const clearNativeText = () => inputRef.current?.clear();
    const editBarHeight = React.useRef(new Animated.Value(0)).current;
    const activePalId = chatSessionStore.activePalId;
    const currentActivePal = palStore.pals.find(pal => pal.id === activePalId);

    const voiceCapture = useVoiceCapture({
      onTranscript: appendTranscript ?? (() => {}),
    });
    const isVoiceCaptureActive =
      asrStore.captureState === 'recording' ||
      asrStore.captureState === 'transcribing';

    // Camera permission hook from react-native-vision-camera
    const {hasPermission, requestPermission} = useCameraPermission();

    const hasActiveModel = !!modelStore.activeModelId;

    // Use `defaultValue` if provided
    const [text, setText] = React.useState(textInputProps?.defaultValue ?? '');
    // State for selected images - use external control when provided
    const [internalSelectedImages, setInternalSelectedImages] = React.useState<
      string[]
    >([]);
    const selectedImages = defaultImages ?? internalSelectedImages;
    const setSelectedImages =
      onDefaultImagesChange ?? setInternalSelectedImages;
    // State for image upload menu
    const [showImageUploadMenu, setShowImageUploadMenu] = React.useState(false);
    // State for showing "model not loaded" helper text
    const [showModelWarning, setShowModelWarning] = React.useState(false);
    const isEditMode = chatSessionStore.isEditMode;
    const isStopping = chatSessionStore.isStopping;

    const styles = createStyles({theme, isEditMode});

    // For camera input, use promptText if provided
    const isVideoCapable =
      currentActivePal && hasVideoCapability(currentActivePal);
    const value =
      isVideoCapable && promptText !== undefined
        ? promptText
        : (textInputProps?.value ?? text);

    React.useEffect(() => {
      if (isEditMode) {
        // Animate edit bar height
        Animated.spring(editBarHeight, {
          toValue: 28,
          useNativeDriver: false,
          friction: 8,
        }).start();
        // Focus input
        inputRef.current?.focus();
      } else {
        Animated.spring(editBarHeight, {
          toValue: 0,
          useNativeDriver: false,
          friction: 8,
        }).start();
        onCancelEdit?.();
      }
    }, [isEditMode, editBarHeight, onCancelEdit]);

    const handleChangeText = (newText: string) => {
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
        setTimeout(() => {
          sendLockRef.current = false;
        }, 600);

        // Check if model is loaded before sending
        if (!hasActiveModel) {
          // Trigger haptic feedback to indicate the action is blocked
          ReactNativeHapticFeedback.trigger(
            'notificationWarning',
            hapticOptions,
          );
          // Show warning helper text
          setShowModelWarning(true);
          // Auto-hide after 3 seconds
          setTimeout(() => setShowModelWarning(false), 3000);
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
        // Clear selected images after sending
        setSelectedImages([]);
      }
    };

    // Handle plus button press to show image upload menu
    const handlePlusButtonPress = () => {
      setShowImageUploadMenu(true);
    };

    // Need to figure this out:
    // Handle taking a photo with the camera using react-native-image-picker
    // but with permission checking from react-native-vision-camera
    const appendExtractedImageText = async (uris: string[]) => {
      const extracted: string[] = [];
      for (let index = 0; index < uris.length; index++) {
        const recognized = (await extractTextFromImage(uris[index])).trim();
        if (recognized) extracted.push(`Фото ${index + 1}:\n${recognized}`);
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

    const handleTakePhoto = async () => {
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
        if (!hasPermission) {
          const permissionResult = await requestPermission();
          if (!permissionResult) {
            Alert.alert(
              l10n.camera.permissionTitle,
              l10n.camera.permissionMessage,
            );
            setShowImageUploadMenu(false);
            return;
          }
        }

        // Disable auto-release during camera operation
        // this is only needed on Android.
        modelStore.disableAutoRelease('camera-photo');

        const result = await launchCamera({
          mediaType: 'photo',
          maxWidth: 1600,
          maxHeight: 1600,
          quality: 0.72,
        });

        if (result.errorCode === 'camera_unavailable') {
          Alert.alert(l10n.camera.errorTitle, l10n.camera.noDevice);
        } else if (result.errorCode) {
          Alert.alert(
            l10n.errors.cameraErrorTitle,
            l10n.errors.cameraErrorMessage,
          );
        } else if (
          result.assets &&
          result.assets.length > 0 &&
          result.assets[0].uri
        ) {
          const uri = await persistChatImage(
            result.assets[0].uri,
            result.assets[0].fileName,
          );
          if (
            modelStore.activeModelCaps?.visionActive ||
            modelStore.activeModel?.origin === ModelOrigin.REMOTE
          ) {
            setSelectedImages([...selectedImages, uri]);
          } else {
            await appendExtractedImageText([uri]);
          }
        }
        setShowImageUploadMenu(false);
      } catch (error) {
        console.error('Error taking photo:', error);
        Alert.alert(
          l10n.errors.cameraErrorTitle,
          l10n.errors.cameraErrorMessage,
        );
      } finally {
        // Re-enable auto-release after camera operation
        modelStore.enableAutoRelease('camera-photo');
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
          quality: 0.72,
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
      onCancelEdit?.();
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
    const isPlusButtonEnabled = !isStreaming;
    const plusColor = onSurfaceColor;

    // Localize the current graded-effort tier through the same table the
    // model-settings chips use; fall back to the raw token for an unlisted one.
    const effortLevelLabels = l10n.components.modelSettingsSheet.effortLevels;
    const localizedEffort =
      reasoningEffort && reasoningEffort in effortLevelLabels
        ? effortLevelLabels[reasoningEffort as keyof typeof effortLevelLabels]
        : reasoningEffort;

    const connectionNotice =
      serverStore.error
        ? uiStore.language === 'ru'
          ? 'Нет соединения с SoRa. Проверьте интернет.'
          : 'SoRa is offline. Check your internet connection.'
        : uiStore.language === 'ru'
          ? 'Подключаем SoRa…'
          : 'Connecting to SoRa…';

    return (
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

          {/* Text Input Area (Top Row) */}
          <View
            style={[
              styles.textInputArea,
              {
                paddingTop: isEditMode
                  ? selectedImages.length > 0
                    ? 8 // Reduced padding when images present in edit mode
                    : 48 // Edit bar height (28px) + normal padding (20px)
                  : selectedImages.length > 0
                    ? 0
                    : 20,
              },
            ]}>
            {/* Subtle Prompt Label for Video Pals */}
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
                {
                  color: onSurfaceColor,
                },
                isVideoCapable && styles.inputWithLabel,
              ]}
              onChangeText={handleChangeText}
              value={value}
              editable={
                isVideoCapable
                  ? !isStreaming && !isCameraActive
                  : textInputProps?.editable !== false
              }
              testID="chat-input"
              accessibilityLabel="Message input"
            />
          </View>

          {/* Control Bar (Bottom Row) */}
          {isVoiceCaptureActive ? (
            <VoiceRecordingBar
              onCancel={voiceCapture.cancel}
              onStop={voiceCapture.stop}
            />
          ) : (
            <View style={styles.controlBar}>
              {/* Left Controls */}
              <View style={styles.leftControls}>
                {/* Attachment action remains available from the composer. */}
                {showImageUpload && !isVideoCapable && (
                  <Menu
                    visible={showImageUploadMenu}
                    onDismiss={() => setShowImageUploadMenu(false)}
                    anchorPosition="top"
                    anchor={
                      <TouchableOpacity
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
                        <PlusIcon width={20} height={20} stroke={plusColor} />
                      </TouchableOpacity>
                    }>
                    <Menu.Item
                      label={l10n.camera?.takePhoto || 'Camera'}
                      icon="camera"
                      onPress={handleTakePhoto}
                    />
                    <Menu.Item
                      label={l10n.common?.gallery || 'Gallery'}
                      icon="image"
                      onPress={handleSelectImages}
                    />
                    <Menu.Item
                      label={uiStore.language === 'ru' ? 'Выбрать файл' : 'Choose file'}
                      icon="file-document"
                      onPress={handleSelectTextFile}
                    />
                  </Menu>
                )}

                {/* Thinking Toggle Button. Graded models (axis-2) cycle
                  off -> low -> medium -> high; effortless models toggle
                  on/off. The label shows the current effort when graded. */}
                {showThinkingToggle && !isCameraActive && (
                  <TouchableOpacity
                    testID="thinking-toggle"
                    style={[
                      styles.thinkingToggleLeft,
                      isThinkingEnabled && {backgroundColor: onSurfaceColor},
                      {borderColor: onSurfaceColorVariant},
                    ]}
                    onPress={() =>
                      supportsEffort && effortValues.length > 0
                        ? onEffortCycle?.()
                        : onThinkingToggle?.(!isThinkingEnabled)
                    }
                    accessibilityLabel={
                      supportsEffort && effortValues.length > 0
                        ? t(
                            l10n.components.chatInput.thinkingToggle
                              .cycleEffort,
                            {
                              level: localizedEffort ?? '',
                            },
                          )
                        : isThinkingEnabled
                          ? l10n.components.chatInput.thinkingToggle
                              .disableThinking
                          : l10n.components.chatInput.thinkingToggle
                              .enableThinking
                    }
                    accessibilityRole="button">
                    <AtomIcon
                      width={14}
                      height={14}
                      stroke={
                        isThinkingEnabled
                          ? inputBackgroundColor
                          : onSurfaceColorVariant
                      }
                      strokeWidth={2}
                    />
                    <Text
                      testID="thinking-toggle-label"
                      numberOfLines={1}
                      style={[
                        styles.thinkingToggleText,
                        isThinkingEnabled
                          ? {color: inputBackgroundColor}
                          : {color: onSurfaceColorVariant},
                      ]}>
                      {supportsEffort && isThinkingEnabled && reasoningEffort
                        ? localizedEffort
                        : l10n.components.chatInput.thinkingToggle.thinkText}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Right Controls */}
              <View style={styles.rightControls}>
                {/* Helper text for model not loaded */}
                {showModelWarning && !hasActiveModel && (
                  <View style={styles.helperTextContainer}>
                    <Text variant="bodySmall" style={styles.helperText}>
                      {connectionNotice}
                    </Text>
                  </View>
                )}

                {/* Voice input (ASR) mic. Self-gates: returns null when voice
                  input is unavailable. */}
                {appendTranscript && !value.trim() && !isStopVisible && (
                  <MicButton
                    onStart={voiceCapture.start}
                    variant="waveform"
                    style={styles.micBeforeSend}
                  />
                )}

                {/* Send/Stop Button */}
                {isStopVisible ? (
                  <StopButton color={onSurfaceColor} onPress={onStopPress} />
                ) : isVideoCapable && !isCameraActive ? (
                  /* Compact Start Video Button for Video Pals */
                  <TouchableOpacity
                    style={[
                      styles.compactVideoButton,
                      {
                        backgroundColor: onSurfaceColor,
                      },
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
                        color={onSurfaceColor}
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
    );
  },
);
