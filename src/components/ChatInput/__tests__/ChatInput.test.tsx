import {act, fireEvent, waitFor} from '@testing-library/react-native';
import * as React from 'react';
import {ScrollView, Alert, TextInput, StyleSheet} from 'react-native';
import {launchImageLibrary} from 'react-native-image-picker';
import {runInAction} from 'mobx';

import {user} from '../../../../jest/fixtures';
import {l10n} from '../../../locales';
import {UserContext} from '../../../utils';
import {ChatInput} from '../ChatInput';
import {render} from '../../../../jest/test-utils';
import {
  palStore,
  chatSessionStore,
  modelStore,
  uiStore,
} from '../../../store';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';

jest.mock('../../../services/soRa', () => ({
  initializeSoRa: jest.fn().mockResolvedValue(undefined),
}));

import {initializeSoRa} from '../../../services/soRa';

jest.mock('../../../utils/chatImageUri', () => ({
  persistChatImage: jest.fn(async (uri: string) => uri),
}));


// Mock react-native-image-picker
jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn(),
}));

jest.mock('../../ChatCameraSheet', () => {
  const React = require('react');
  const {View, Text, Pressable} = require('react-native');
  return {
    ChatCameraSheet: ({isVisible, onClose}: any) =>
      isVisible ? (
        <View testID="chat-camera-sheet">
          <Text>In-app camera preview</Text>
          <Pressable testID="mock-camera-close" onPress={onClose} />
        </View>
      ) : null,
  };
});

jest.spyOn(Alert, 'alert');

const renderScrollable = () => <ScrollView />;
const attachmentButtonLabel = () =>
  uiStore.language === 'ru' ? 'Добавить вложение' : 'Add attachment';

describe('input', () => {
  it('send button', () => {
    expect.assertions(2);
    // Set up an active model for the test
    runInAction(() => {
      modelStore.activeModelId = 'test-model-id';
    });
    const onSendPress = jest.fn();
    const {getByPlaceholderText, getByLabelText} = render(
      <UserContext.Provider value={user}>
        <ChatInput
          {...{
            onSendPress,
            sendButtonVisibilityMode: 'editing',
            textInputProps: {value: 'text'},
          }}
        />
      </UserContext.Provider>,
    );
    const textInput = getByPlaceholderText(
      l10n.en.components.chatInput.inputPlaceholder,
    );
    fireEvent.changeText(textInput, 'text');
    const button = getByLabelText(
      l10n.en.components.sendButton.accessibilityLabel,
    );
    fireEvent.press(button);
    expect(onSendPress).toHaveBeenCalledWith({text: 'text', type: 'text'});
    expect(textInput.props).toHaveProperty('value', 'text');
  });

  it('retries cloud model discovery when send is pressed offline and preserves the draft', async () => {
    const previousModelId = modelStore.activeModelId;
    runInAction(() => {
      modelStore.activeModelId = undefined;
    });
    jest.mocked(initializeSoRa).mockClear();

    try {
      const onSendPress = jest.fn();
      const {getByTestId, getByLabelText} = render(
        <UserContext.Provider value={user}>
          <ChatInput
            onSendPress={onSendPress}
            sendButtonVisibilityMode="editing"
          />
        </UserContext.Provider>,
      );

      const input = getByTestId('chat-input');
      fireEvent.changeText(input, 'keep this message');
      fireEvent.press(
        getByLabelText(l10n.en.components.sendButton.accessibilityLabel),
      );

      expect(initializeSoRa).toHaveBeenCalledTimes(1);
      expect(onSendPress).not.toHaveBeenCalled();
      expect(getByTestId('chat-input').props.value).toBe('keep this message');

      // Once reconnection succeeds, the preserved draft must be sendable
      // immediately; the offline attempt must not leave a stale debounce lock.
      await act(async () => {
        runInAction(() => {
          modelStore.activeModelId = 'reconnected-model';
        });
      });
      fireEvent.press(
        getByLabelText(l10n.en.components.sendButton.accessibilityLabel),
      );
      expect(onSendPress).toHaveBeenCalledWith({
        text: 'keep this message',
        type: 'text',
      });
    } finally {
      runInAction(() => {
        modelStore.activeModelId = previousModelId;
      });
    }
  });

  it('expands multiline input and scrolls only after reaching its height limit', () => {
    const {getByTestId} = render(
      <UserContext.Provider value={user}>
        <ChatInput onSendPress={jest.fn()} sendButtonVisibilityMode="editing" />
      </UserContext.Provider>,
    );
    const textInput = getByTestId('chat-input');
    const composerInputArea = getByTestId('composer-input-area');
    const composerRow = getByTestId('composer-row');

    fireEvent(textInput, 'contentSizeChange', {
      nativeEvent: {contentSize: {height: 196, width: 280}},
    });
    expect(StyleSheet.flatten(textInput.props.style).height).toBe(212);
    expect(StyleSheet.flatten(composerInputArea.props.style).height).toBe(212);
    expect(StyleSheet.flatten(composerRow.props.style).height).toBe(226);
    expect(textInput.props.scrollEnabled).toBe(false);

    fireEvent(textInput, 'contentSizeChange', {
      nativeEvent: {contentSize: {height: 900, width: 280}},
    });
    expect(StyleSheet.flatten(textInput.props.style).height).toBeGreaterThan(124);
    expect(StyleSheet.flatten(composerInputArea.props.style).height).toBe(
      StyleSheet.flatten(textInput.props.style).height,
    );
    expect(StyleSheet.flatten(composerRow.props.style).height).toBe(
      StyleSheet.flatten(composerInputArea.props.style).height + 14,
    );
    expect(textInput.props.scrollEnabled).toBe(true);
  });

  it('re-enables Android content-size measurement after the empty composer was laid out', () => {
    const {getByTestId} = render(
      <UserContext.Provider value={user}>
        <ChatInput onSendPress={jest.fn()} sendButtonVisibilityMode="editing" />
      </UserContext.Provider>,
    );
    const textInput = getByTestId('chat-input');
    const measurement = getByTestId('chat-input-measurement');

    // The initial placeholder measurement must not permanently suppress
    // later TextInput content-size events.
    fireEvent(measurement, 'textLayout', {
      nativeEvent: {lines: [{y: 0, height: 22, width: 280, text: ' '}]},
    });
    fireEvent.changeText(textInput, 'A'.repeat(600));
    fireEvent(textInput, 'contentSizeChange', {
      nativeEvent: {contentSize: {height: 196, width: 280}},
    });

    expect(StyleSheet.flatten(textInput.props.style).height).toBe(212);
    expect(textInput.props.scrollEnabled).toBe(false);
  });

  it('keeps the complete pasted draft available to the text measurement mirror', () => {
    const {getByTestId} = render(
      <UserContext.Provider value={user}>
        <ChatInput onSendPress={jest.fn()} sendButtonVisibilityMode="editing" />
      </UserContext.Provider>,
    );
    const textInput = getByTestId('chat-input');
    const draft = 'P'.repeat(6000);

    fireEvent.changeText(textInput, draft);

    expect(getByTestId('chat-input-measurement').props.children).toBe(draft);
  });

  it('ignores a delayed hidden-text layout event from the previous draft', () => {
    const {getByTestId} = render(
      <UserContext.Provider value={user}>
        <ChatInput onSendPress={jest.fn()} sendButtonVisibilityMode="editing" />
      </UserContext.Provider>,
    );
    const textInput = getByTestId('chat-input');
    const measurement = getByTestId('chat-input-measurement');

    fireEvent.changeText(textInput, 'older draft');
    const staleLayoutHandler = measurement.props.onTextLayout;

    fireEvent.changeText(textInput, 'new draft');
    const heightBeforeStaleEvent = StyleSheet.flatten(
      getByTestId('chat-input').props.style,
    ).height;

    staleLayoutHandler({
      nativeEvent: {
        lines: [
          {y: 0, height: 22},
          {y: 22, height: 22},
          {y: 44, height: 22},
          {y: 66, height: 22},
          {y: 88, height: 22},
        ],
      },
    });

    expect(StyleSheet.flatten(getByTestId('chat-input').props.style).height).toBe(
      heightBeforeStaleEvent,
    );
  });

  it('measures automatic wrapping, caps height, scrolls at the limit and shrinks again', () => {
    const {getByTestId} = render(
      <UserContext.Provider value={user}>
        <ChatInput onSendPress={jest.fn()} sendButtonVisibilityMode="editing" />
      </UserContext.Provider>,
    );
    const textInput = getByTestId('chat-input');
    const measurement = getByTestId('chat-input-measurement');
    const emitLines = (count: number) => {
      fireEvent(measurement, 'textLayout', {
        nativeEvent: {
          lines: Array.from({length: count}, (_, index) => ({
            y: index * 22,
            height: 22,
            width: 280,
            text: 'wrapped line',
          })),
        },
      });
    };

    // No explicit newlines: line wrapping alone grows the composer.
    fireEvent.changeText(textInput, 'A'.repeat(600));
    emitLines(6);
    expect(StyleSheet.flatten(textInput.props.style).height).toBe(148);
    expect(textInput.props.scrollEnabled).toBe(false);

    // A late Android measurement from an older one-line layout cannot shrink
    // the composer after the mirrored Text has measured the current draft.
    fireEvent(textInput, 'contentSizeChange', {
      nativeEvent: {contentSize: {height: 20, width: 280}},
    });
    expect(StyleSheet.flatten(textInput.props.style).height).toBe(148);

    // Long pasted content is bounded by the viewport-aware maximum.
    emitLines(30);
    const maximumHeight = StyleSheet.flatten(textInput.props.style).height;
    expect(maximumHeight).toBeLessThanOrEqual(320);
    expect(maximumHeight).toBeGreaterThan(148);
    expect(textInput.props.scrollEnabled).toBe(true);

    // Deleting most of the text remeasures the remaining one/two lines.
    fireEvent.changeText(textInput, 'short draft');
    emitLines(2);
    expect(StyleSheet.flatten(textInput.props.style).height).toBe(60);
    expect(textInput.props.scrollEnabled).toBe(false);
  });

  it('sizes an initially multiline controlled draft and collapses after it is cleared externally', async () => {
    const makeInput = (value: string) => (
      <UserContext.Provider value={user}>
        <ChatInput
          onSendPress={jest.fn()}
          sendButtonVisibilityMode="editing"
          textInputProps={{value, onChangeText: jest.fn()}}
        />
      </UserContext.Provider>
    );
    const {getByTestId, rerender} = render(
      makeInput('first line\nsecond line\nthird line'),
    );
    const textInput = getByTestId('chat-input');

    expect(StyleSheet.flatten(textInput.props.style).height).toBe(82);

    // Android may report a stale native height after the first controlled
    // render; explicit line breaks must keep the composer from shrinking.
    fireEvent(textInput, 'contentSizeChange', {
      nativeEvent: {contentSize: {height: 52, width: 280}},
    });
    expect(StyleSheet.flatten(textInput.props.style).height).toBe(82);

    rerender(makeInput(''));
    await waitFor(() => {
      expect(StyleSheet.flatten(getByTestId('chat-input').props.style).height).toBe(40);
    });
  });

  it('sends a text message', () => {
    expect.assertions(2);
    // Set up an active model for the test
    runInAction(() => {
      modelStore.activeModelId = 'test-model-id';
    });
    const onSendPress = jest.fn();
    const {getByPlaceholderText, getByLabelText} = render(
      <UserContext.Provider value={user}>
        <ChatInput
          {...{
            onSendPress,
            renderScrollable,
            sendButtonVisibilityMode: 'editing',
          }}
        />
      </UserContext.Provider>,
    );
    const textInput = getByPlaceholderText(
      l10n.en.components.chatInput.inputPlaceholder,
    );
    fireEvent.changeText(textInput, 'text');
    const button = getByLabelText(
      l10n.en.components.sendButton.accessibilityLabel,
    );
    fireEvent.press(button);
    expect(onSendPress).toHaveBeenCalledWith({text: 'text', type: 'text'});
    expect(textInput.props).toHaveProperty('value', '');
  });

  describe('while a send waits for a stopped run to drain', () => {
    beforeEach(() => {
      runInAction(() => {
        modelStore.activeModelId = 'test-model-id';
      });
      chatSessionStore.isStopping = true;
    });

    afterEach(() => {
      chatSessionStore.isStopping = false;
    });

    it('disables Send, announced as disabled, and keeps the typed text', () => {
      const onSendPress = jest.fn();
      const {getByPlaceholderText, getByLabelText} = render(
        <UserContext.Provider value={user}>
          <ChatInput
            {...{
              onSendPress,
              renderScrollable,
              sendButtonVisibilityMode: 'editing',
            }}
          />
        </UserContext.Provider>,
      );
      const textInput = getByPlaceholderText(
        l10n.en.components.chatInput.inputPlaceholder,
      );
      fireEvent.changeText(textInput, 'second message');
      const button = getByLabelText(
        l10n.en.components.sendButton.accessibilityLabel,
      );

      expect(button.props.accessibilityState).toEqual(
        expect.objectContaining({disabled: true}),
      );
      fireEvent.press(button);
      expect(onSendPress).not.toHaveBeenCalled();
      expect(textInput.props.value).toBe('second message');
    });
  });

  it('sends a text message if onChangeText and value are provided', () => {
    expect.assertions(2);
    // Set up an active model for the test
    runInAction(() => {
      modelStore.activeModelId = 'test-model-id';
    });
    const onSendPress = jest.fn();
    const value = 'value';
    const onChangeText = jest.fn(newValue => {
      rerender(
        <UserContext.Provider value={user}>
          <ChatInput
            {...{
              onSendPress,
              renderScrollable,
              sendButtonVisibilityMode: 'editing',
              textInputProps: {onChangeText, value: newValue},
            }}
          />
        </UserContext.Provider>,
      );
    });
    const {getByPlaceholderText, getByLabelText, rerender} = render(
      <UserContext.Provider value={user}>
        <ChatInput
          {...{
            onSendPress,
            renderScrollable,
            sendButtonVisibilityMode: 'editing',
            textInputProps: {onChangeText, value},
          }}
        />
      </UserContext.Provider>,
    );
    const textInput = getByPlaceholderText(
      l10n.en.components.chatInput.inputPlaceholder,
    );
    fireEvent.changeText(textInput, 'text');
    const button = getByLabelText(
      l10n.en.components.sendButton.accessibilityLabel,
    );
    fireEvent.press(button);
    expect(onSendPress).toHaveBeenCalledWith({text: 'text', type: 'text'});
    expect(textInput.props).toHaveProperty('value', 'text');
  });

  it('sends a text message if onChangeText is provided', () => {
    expect.assertions(2);
    // Set up an active model for the test
    runInAction(() => {
      modelStore.activeModelId = 'test-model-id';
    });
    const onSendPress = jest.fn();
    const onChangeText = jest.fn();
    const {getByPlaceholderText, getByLabelText} = render(
      <UserContext.Provider value={user}>
        <ChatInput
          {...{
            onSendPress,
            renderScrollable,
            sendButtonVisibilityMode: 'editing',
            textInputProps: {onChangeText},
          }}
        />
      </UserContext.Provider>,
    );
    const textInput = getByPlaceholderText(
      l10n.en.components.chatInput.inputPlaceholder,
    );
    fireEvent.changeText(textInput, 'text');
    const button = getByLabelText(
      l10n.en.components.sendButton.accessibilityLabel,
    );
    fireEvent.press(button);
    expect(onSendPress).toHaveBeenCalledWith({text: 'text', type: 'text'});
    expect(textInput.props).toHaveProperty('value', '');
  });

  it('sends a text message if value is provided', async () => {
    expect.assertions(2);
    // Set up an active model for the test
    runInAction(() => {
      modelStore.activeModelId = 'test-model-id';
    });
    const onSendPress = jest.fn();
    const value = 'value';
    const {getByPlaceholderText, getByLabelText} = render(
      <UserContext.Provider value={user}>
        <ChatInput
          {...{
            onSendPress,
            renderScrollable,
            sendButtonVisibilityMode: 'editing',
            textInputProps: {value},
          }}
        />
      </UserContext.Provider>,
    );
    const textInput = getByPlaceholderText(
      l10n.en.components.chatInput.inputPlaceholder,
    );
    await waitFor(() => fireEvent.changeText(textInput, 'text')); // Wait for the input to update

    const button = getByLabelText(
      l10n.en.components.sendButton.accessibilityLabel,
    );
    await waitFor(() => fireEvent.press(button)); // Wait for the press event to be processed

    expect(onSendPress).toHaveBeenCalledWith({text: value, type: 'text'});
    expect(textInput.props).toHaveProperty('value', value);
  });

  it('sends a text message if defaultValue is provided', () => {
    expect.assertions(2);
    // Set up an active model for the test
    runInAction(() => {
      modelStore.activeModelId = 'test-model-id';
    });
    const onSendPress = jest.fn();
    const defaultValue = 'defaultValue';
    const {getByPlaceholderText, getByLabelText} = render(
      <UserContext.Provider value={user}>
        <ChatInput
          {...{
            onSendPress,
            renderScrollable,
            sendButtonVisibilityMode: 'editing',
            textInputProps: {defaultValue},
          }}
        />
      </UserContext.Provider>,
    );
    const textInput = getByPlaceholderText(
      l10n.en.components.chatInput.inputPlaceholder,
    );
    const button = getByLabelText(
      l10n.en.components.sendButton.accessibilityLabel,
    );
    fireEvent.press(button);
    expect(onSendPress).toHaveBeenCalledWith({
      text: defaultValue,
      type: 'text',
    });
    expect(textInput.props).toHaveProperty('value', '');
  });

  it('shows stop button when isStopVisible is true', () => {
    expect.assertions(1);
    const onStopPress = jest.fn();
    const onSendPress = jest.fn();
    const {getByTestId} = render(
      <UserContext.Provider value={user}>
        <ChatInput
          {...{
            onSendPress,
            onStopPress,
            isStopVisible: true,
            sendButtonVisibilityMode: 'editing',
          }}
        />
      </UserContext.Provider>,
    );
    const stopButton = getByTestId('stop-button');
    fireEvent.press(stopButton);
    expect(onStopPress).toHaveBeenCalledTimes(1);
  });

  it('shows plus button for image upload when showImageUpload is true', () => {
    expect.assertions(2);
    const onSendPress = jest.fn();
    const {getByLabelText} = render(
      <UserContext.Provider value={user}>
        <ChatInput
          {...{
            onSendPress,
            showImageUpload: true,
            isVisionEnabled: true,
            sendButtonVisibilityMode: 'editing',
          }}
        />
      </UserContext.Provider>,
    );

    const plusButton = getByLabelText(attachmentButtonLabel());
    expect(plusButton).toBeDefined();
    expect(StyleSheet.flatten(plusButton.props.style)).toEqual(
      expect.objectContaining({width: 40, height: 40, borderRadius: 20}),
    );
  });

  it('does not show plus button when showImageUpload is false', () => {
    expect.assertions(1);
    const onSendPress = jest.fn();
    const {queryByLabelText} = render(
      <UserContext.Provider value={user}>
        <ChatInput
          {...{
            onSendPress,
            showImageUpload: false,
            sendButtonVisibilityMode: 'editing',
          }}
        />
      </UserContext.Provider>,
    );

    const plusButton = queryByLabelText(attachmentButtonLabel());
    expect(plusButton).toBeNull();
  });

  it('renders plus button correctly when vision is enabled', () => {
    expect.assertions(2);
    const onSendPress = jest.fn();
    const {getByLabelText} = render(
      <UserContext.Provider value={user}>
        <ChatInput
          {...{
            onSendPress,
            showImageUpload: true,
            isVisionEnabled: true,
            sendButtonVisibilityMode: 'editing',
          }}
        />
      </UserContext.Provider>,
    );

    const plusButton = getByLabelText(attachmentButtonLabel());
    expect(plusButton).toBeTruthy();
    expect(plusButton.props.accessibilityState.disabled).toBe(false);
  });

  it('keeps reasoning inside the plus menu instead of taking composer row space', async () => {
    const pal = await palStore.createPal({
      type: 'local',
      name: 'A Pal With A Name Too Long For The Composer Row',
      systemPrompt: 'Test pal',
      originalSystemPrompt: 'Test pal',
      isSystemPromptChanged: false,
      useAIPrompt: false,
      parameters: {},
      parameterSchema: [],
      source: 'local',
    });
    const originalActivePalId = Object.getOwnPropertyDescriptor(
      chatSessionStore,
      'activePalId',
    );
    const originalActiveModelId = modelStore.activeModelId;
    Object.defineProperty(chatSessionStore, 'activePalId', {
      get: jest.fn(() => pal.id),
      configurable: true,
    });
    runInAction(() => {
      modelStore.activeModelId = 'model-1';
    });

    try {
      const {getByLabelText, getByText, queryByTestId} = render(
        <UserContext.Provider value={user}>
          <ChatInput
            {...{
              onSendPress: jest.fn(),
              sendButtonVisibilityMode: 'editing',
              showImageUpload: true,
              showThinkingToggle: true,
            }}
          />
        </UserContext.Provider>,
      );

      expect(getByLabelText(attachmentButtonLabel())).toBeTruthy();
      expect(queryByTestId('pal-selector')).toBeNull();
      expect(queryByTestId('thinking-toggle-label')).toBeNull();
      fireEvent.press(getByLabelText(attachmentButtonLabel()));
      await waitFor(() => {
        expect(
          getByText(l10n.en.components.chatInput.thinkingToggle.enableThinking),
        ).toBeTruthy();
      });
    } finally {
      runInAction(() => {
        modelStore.activeModelId = originalActiveModelId;
      });
      if (originalActivePalId) {
        Object.defineProperty(
          chatSessionStore,
          'activePalId',
          originalActivePalId,
        );
      }
    }
  });

  it('shows video button for video pal type', async () => {
    expect.assertions(1);

    // Create a video pal and set it as active
    const videoPal = await palStore.createPal({
      type: 'local',
      name: 'Test Video Pal',
      systemPrompt: 'Test video pal',
      originalSystemPrompt: 'Test video pal',
      isSystemPromptChanged: false,
      useAIPrompt: false,
      parameters: {captureInterval: '3000'},
      parameterSchema: [
        {
          key: 'captureInterval',
          type: 'text',
          label: 'Capture Interval',
          required: true,
        },
      ],
      source: 'local',
      capabilities: {video: true},
    });

    // Mock the activePalId getter to return our video pal's ID
    const originalActivePalId = Object.getOwnPropertyDescriptor(
      chatSessionStore,
      'activePalId',
    );
    Object.defineProperty(chatSessionStore, 'activePalId', {
      get: jest.fn(() => videoPal.id),
      configurable: true,
    });

    const onSendPress = jest.fn();
    const onStartCamera = jest.fn();
    const {getByText, unmount} = render(
      <UserContext.Provider value={user}>
        <ChatInput
          {...{
            onSendPress,
            onStartCamera,
            sendButtonVisibilityMode: 'editing',
          }}
        />
      </UserContext.Provider>,
    );

    const videoButton = getByText('Start Camera');
    fireEvent.press(videoButton);
    expect(onStartCamera).toHaveBeenCalledTimes(1);

    // Cleanup: restore original activePalId mock
    unmount();
    if (originalActivePalId) {
      Object.defineProperty(
        chatSessionStore,
        'activePalId',
        originalActivePalId,
      );
    }
  });

  it('handles prompt text change for video pal', async () => {
    expect.assertions(1);

    // Create a video pal and set it as active
    const videoPal = await palStore.createPal({
      type: 'local',
      name: 'Test Video Pal',
      systemPrompt: 'Test video pal',
      originalSystemPrompt: 'Test video pal',
      isSystemPromptChanged: false,
      useAIPrompt: false,
      parameters: {captureInterval: '3000'},
      parameterSchema: [
        {
          key: 'captureInterval',
          type: 'text',
          label: 'Capture Interval',
          required: true,
        },
      ],
      source: 'local',
      capabilities: {video: true},
    });

    // Mock the activePalId getter to return our video pal's ID
    const originalActivePalId = Object.getOwnPropertyDescriptor(
      chatSessionStore,
      'activePalId',
    );
    Object.defineProperty(chatSessionStore, 'activePalId', {
      get: jest.fn(() => videoPal.id),
      configurable: true,
    });

    const onSendPress = jest.fn();
    const onPromptTextChange = jest.fn();
    const {getByPlaceholderText, unmount} = render(
      <UserContext.Provider value={user}>
        <ChatInput
          {...{
            onSendPress,
            onPromptTextChange,
            promptText: 'initial text',
            sendButtonVisibilityMode: 'editing',
          }}
        />
      </UserContext.Provider>,
    );

    const textInput = getByPlaceholderText(l10n.en.video.promptPlaceholder);
    fireEvent.changeText(textInput, 'new text');
    expect(onPromptTextChange).toHaveBeenCalledWith('new text');

    // Cleanup: restore original activePalId mock
    unmount();
    if (originalActivePalId) {
      Object.defineProperty(
        chatSessionStore,
        'activePalId',
        originalActivePalId,
      );
    }
  });

  it('hides plus button when image upload is disabled', () => {
    expect.assertions(1);
    const onSendPress = jest.fn();
    const {queryByLabelText} = render(
      <UserContext.Provider value={user}>
        <ChatInput
          {...{
            onSendPress,
            showImageUpload: false,
            sendButtonVisibilityMode: 'editing',
          }}
        />
      </UserContext.Provider>,
    );

    // Text-only models: no image button at all (it would be a dead control).
    expect(queryByLabelText(attachmentButtonLabel())).toBeNull();
  });

  it('enables plus button when vision is enabled', () => {
    expect.assertions(1);
    const onSendPress = jest.fn();
    const {getByLabelText} = render(
      <UserContext.Provider value={user}>
        <ChatInput
          {...{
            onSendPress,
            showImageUpload: true,
            isVisionEnabled: true,
            sendButtonVisibilityMode: 'editing',
          }}
        />
      </UserContext.Provider>,
    );

    const plusButton = getByLabelText(attachmentButtonLabel());
    expect(plusButton.props.accessibilityState.disabled).toBe(false);
  });

  it('shows send button with always visibility mode', () => {
    expect.assertions(1);
    const onSendPress = jest.fn();
    const {getByLabelText} = render(
      <UserContext.Provider value={user}>
        <ChatInput
          {...{
            onSendPress,
            sendButtonVisibilityMode: 'always',
          }}
        />
      </UserContext.Provider>,
    );

    const sendButton = getByLabelText(
      l10n.en.components.sendButton.accessibilityLabel,
    );
    expect(sendButton).toBeTruthy();
  });

  it('sends message with images when images are selected', () => {
    expect.assertions(1);
    // Set up an active model for the test
    runInAction(() => {
      modelStore.activeModelId = 'test-model-id';
    });
    const onSendPress = jest.fn();
    const {getByPlaceholderText, getByLabelText} = render(
      <UserContext.Provider value={user}>
        <ChatInput
          {...{
            onSendPress,
            sendButtonVisibilityMode: 'editing',
          }}
        />
      </UserContext.Provider>,
    );

    const textInput = getByPlaceholderText(
      l10n.en.components.chatInput.inputPlaceholder,
    );
    fireEvent.changeText(textInput, 'test message');

    const sendButton = getByLabelText(
      l10n.en.components.sendButton.accessibilityLabel,
    );
    fireEvent.press(sendButton);

    expect(onSendPress).toHaveBeenCalledWith({
      text: 'test message',
      type: 'text',
    });
  });

  describe('Image Upload Functionality', () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('opens image upload menu when plus button is pressed', () => {
      const onSendPress = jest.fn();
      const {getByLabelText} = render(
        <UserContext.Provider value={user}>
          <ChatInput
            {...{
              onSendPress,
              showImageUpload: true,
              isVisionEnabled: true,
              sendButtonVisibilityMode: 'editing',
            }}
          />
        </UserContext.Provider>,
      );

      const plusButton = getByLabelText(attachmentButtonLabel());
      fireEvent.press(plusButton);

      // Menu should be visible after pressing plus button
      // This would need to be tested with the actual menu implementation
    });

    it('opens the in-app camera preview from the attachment menu', async () => {
      const onSendPress = jest.fn();
      const screen = render(
        <UserContext.Provider value={user}>
          <ChatInput
            {...{
              onSendPress,
              showImageUpload: true,
              sendButtonVisibilityMode: 'editing',
            }}
          />
        </UserContext.Provider>,
      );

      fireEvent.press(screen.getByLabelText(attachmentButtonLabel()));
      fireEvent.press(await screen.findByText(l10n.en.camera.takePhoto));

      expect(await screen.findByTestId('chat-camera-sheet')).toBeTruthy();
      expect(screen.getByText('In-app camera preview')).toBeTruthy();

      fireEvent.press(screen.getByTestId('mock-camera-close'));
      await waitFor(() => {
        expect(screen.queryByTestId('chat-camera-sheet')).toBeNull();
      });
    });

    it('handles image library selection successfully', async () => {
      const mockResult = {
        assets: [{uri: 'file://test-library-photo.jpg'}],
      };
      (launchImageLibrary as jest.Mock).mockResolvedValue(mockResult);

      const onSendPress = jest.fn();
      const {getByLabelText} = render(
        <UserContext.Provider value={user}>
          <ChatInput
            {...{
              onSendPress,
              showImageUpload: true,
              isVisionEnabled: true,
              sendButtonVisibilityMode: 'editing',
            }}
          />
        </UserContext.Provider>,
      );

      const plusButton = getByLabelText(attachmentButtonLabel());
      fireEvent.press(plusButton);

      // Test that the component renders correctly with image library functionality
      expect(plusButton).toBeTruthy();
      expect(launchImageLibrary).toHaveBeenCalledTimes(0); // Not called until menu interaction
    });

    it('sends selected images even when the text field is empty', () => {
      runInAction(() => {
        modelStore.activeModelId = 'test-model-id';
      });
      const onSendPress = jest.fn();
      const defaultImages = ['file://image1.jpg', 'file://image2.jpg'];
      const {getByLabelText} = render(
        <UserContext.Provider value={user}>
          <ChatInput
            {...{
              onSendPress,
              showImageUpload: true,
              sendButtonVisibilityMode: 'editing',
              defaultImages,
            }}
          />
        </UserContext.Provider>,
      );

      const sendButton = getByLabelText(
        l10n.en.components.sendButton.accessibilityLabel,
      );
      fireEvent.press(sendButton);

      expect(onSendPress).toHaveBeenCalledWith({
        text: '',
        type: 'text',
        imageUris: defaultImages,
      });
    });

    it('sends selected images together with text in the controlled composer', () => {
      runInAction(() => {
        modelStore.activeModelId = 'test-model-id';
      });
      const onSendPress = jest.fn();
      const onChangeText = jest.fn();
      const defaultImages = ['file://image1.jpg'];
      const {getByLabelText} = render(
        <UserContext.Provider value={user}>
          <ChatInput
            {...{
              onSendPress,
              showImageUpload: true,
              sendButtonVisibilityMode: 'editing',
              defaultImages,
              textInputProps: {value: 'Describe this picture', onChangeText},
            }}
          />
        </UserContext.Provider>,
      );

      fireEvent.press(
        getByLabelText(l10n.en.components.sendButton.accessibilityLabel),
      );
      expect(onSendPress).toHaveBeenCalledWith({
        text: 'Describe this picture',
        type: 'text',
        imageUris: defaultImages,
      });
    });
  });

  describe('Edit Mode Functionality', () => {
    beforeEach(() => {
      jest.clearAllMocks();
      runInAction(() => {
        chatSessionStore.isEditMode = false;
      });
    });

    it('does not clear a normal draft when the composer first mounts', () => {
      const onCancelEdit = jest.fn();
      render(
        <UserContext.Provider value={user}>
          <ChatInput onSendPress={jest.fn()} onCancelEdit={onCancelEdit} />
        </UserContext.Provider>,
      );

      expect(onCancelEdit).not.toHaveBeenCalled();
    });

    it('shows edit bar when in edit mode', () => {
      runInAction(() => {
        chatSessionStore.isEditMode = true;
      });
      const onSendPress = jest.fn();
      const onCancelEdit = jest.fn();

      render(
        <UserContext.Provider value={user}>
          <ChatInput
            {...{
              onSendPress,
              onCancelEdit,
              sendButtonVisibilityMode: 'editing',
            }}
          />
        </UserContext.Provider>,
      );

      expect(onCancelEdit).not.toHaveBeenCalled(); // Should not be called on render
    });

    it('calls onCancelEdit when cancel button is pressed', () => {
      const onSendPress = jest.fn();
      const onCancelEdit = jest.fn(() => {
        runInAction(() => {
          chatSessionStore.isEditMode = false;
        });
      });

      // Start with edit mode enabled
      runInAction(() => {
        chatSessionStore.isEditMode = true;
      });

      const {getByTestId} = render(
        <UserContext.Provider value={user}>
          <ChatInput
            {...{
              onSendPress,
              onCancelEdit,
              sendButtonVisibilityMode: 'editing',
            }}
          />
        </UserContext.Provider>,
      );

      // Find and press the cancel button in the edit bar
      const cancelButton = getByTestId('icon-button');
      fireEvent.press(cancelButton);

      expect(onCancelEdit).toHaveBeenCalledTimes(1);
    });
  });

  describe('Model Not Loaded Feedback', () => {
    it('shows warning and haptic feedback when trying to send without model', async () => {
      // Mock haptic feedback
      const hapticTriggerSpy = jest.spyOn(ReactNativeHapticFeedback, 'trigger');

      // Ensure no model is loaded
      runInAction(() => {
        modelStore.activeModelId = undefined;
        modelStore.context = undefined;
      });

      const onSendPress = jest.fn();

      const {getByPlaceholderText, getByLabelText, getByText} = render(
        <UserContext.Provider value={user}>
          <ChatInput
            {...{
              onSendPress,
              renderScrollable,
              sendButtonVisibilityMode: 'editing',
            }}
          />
        </UserContext.Provider>,
      );

      const input = getByPlaceholderText(
        l10n.en.components.chatInput.inputPlaceholder,
      );
      fireEvent.changeText(input, 'Test message');

      const sendButton = getByLabelText(
        l10n.en.components.sendButton.accessibilityLabel,
      );
      fireEvent.press(sendButton);

      // Verify haptic feedback was triggered
      expect(hapticTriggerSpy).toHaveBeenCalledWith('notificationWarning', {
        enableVibrateFallback: true,
        ignoreAndroidSystemSettings: false,
      });

      // Verify helper text is displayed
      expect(
        getByText(
          uiStore.language === 'ru'
            ? 'Подключаем Ondrix…'
            : 'Connecting to Ondrix…',
        ),
      ).toBeTruthy();

      // Verify onSendPress was NOT called
      expect(onSendPress).not.toHaveBeenCalled();

      hapticTriggerSpy.mockRestore();
    });

    it('allows sending when model is loaded', async () => {
      const onSendPress = jest.fn();

      // Ensure model is loaded
      runInAction(() => {
        modelStore.activeModelId = 'test-model';
        modelStore.context = {id: 'test-context'} as any;
      });

      const {getByPlaceholderText, getByLabelText} = render(
        <UserContext.Provider value={user}>
          <ChatInput
            {...{
              onSendPress,
              renderScrollable,
              sendButtonVisibilityMode: 'editing',
            }}
          />
        </UserContext.Provider>,
      );

      const input = getByPlaceholderText(
        l10n.en.components.chatInput.inputPlaceholder,
      );
      fireEvent.changeText(input, 'Test message');

      const sendButton = getByLabelText(
        l10n.en.components.sendButton.accessibilityLabel,
      );
      fireEvent.press(sendButton);

      // Verify onSendPress WAS called
      expect(onSendPress).toHaveBeenCalledWith({
        text: 'Test message',
        type: 'text',
        imageUris: undefined,
      });
    });
  });
});

describe('native text clear', () => {
  const clear = TextInput.prototype.clear as jest.Mock;

  const renderInput = (props = {}) =>
    render(
      <UserContext.Provider value={user}>
        <ChatInput
          {...{
            onSendPress: jest.fn(),
            renderScrollable,
            sendButtonVisibilityMode: 'editing',
            ...props,
          }}
        />
      </UserContext.Provider>,
    );

  const typeAndSend = ({getByPlaceholderText, getByLabelText}: any) => {
    fireEvent.changeText(
      getByPlaceholderText(l10n.en.components.chatInput.inputPlaceholder),
      'line one\nline two\nline three',
    );
    fireEvent.press(
      getByLabelText(l10n.en.components.sendButton.accessibilityLabel),
    );
  };

  beforeEach(() => {
    clear.mockClear();
    runInAction(() => {
      modelStore.activeModelId = 'test-model-id';
      chatSessionStore.isEditMode = false;
    });
  });

  it('clears the native text when a message is sent', () => {
    const onSendPress = jest.fn();
    typeAndSend(renderInput({onSendPress}));
    expect(onSendPress).toHaveBeenCalledTimes(1);
    expect(clear).toHaveBeenCalledTimes(1);
  });

  it('keeps the native text when the send is blocked without a model', () => {
    runInAction(() => {
      modelStore.activeModelId = undefined;
    });
    const onSendPress = jest.fn();
    typeAndSend(renderInput({onSendPress}));
    expect(onSendPress).not.toHaveBeenCalled();
    expect(clear).not.toHaveBeenCalled();
  });

  it('clears the native text when an edit is cancelled', () => {
    runInAction(() => {
      chatSessionStore.isEditMode = true;
    });
    const onCancelEdit = jest.fn();
    const {getByTestId} = renderInput({onCancelEdit});
    fireEvent.press(getByTestId('icon-button'));
    expect(onCancelEdit).toHaveBeenCalledTimes(1);
    expect(clear).toHaveBeenCalledTimes(1);
  });
});
