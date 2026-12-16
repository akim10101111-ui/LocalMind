/**
 * Reasoning controls are accessed through the composer attachment menu.
 * These tests verify that the menu preserves both toggle and effort-cycle behavior.
 */
import React from 'react';
import {render, fireEvent} from '@testing-library/react-native';
import {ChatInput} from '../ChatInput';
import {UserContext} from '../../../utils';

jest.mock('../../../hooks', () => ({
  useTheme: () => ({
    dark: false,
    colors: {
      primary: '#007AFF',
      onPrimary: '#FFFFFF',
      surface: '#FFFFFF',
      onSurface: '#000000',
      inverseOnSurface: '#FFFFFF',
      inverseSurface: '#000000',
      onSurfaceVariant: '#666666',
      border: '#DDDDDD',
      shadow: '#000000',
      outlineVariant: '#DDDDDD',
      surfaceVariant: '#EEEEEE',
      errorContainer: '#FFEEEE',
      onErrorContainer: '#990000',
    },
    fonts: {inputTextStyle: {fontSize: 16, fontFamily: 'System'}},
  }),
  useVoiceCapture: () => ({
    start: jest.fn(),
    stop: jest.fn(),
    cancel: jest.fn(),
  }),
}));

jest.mock('../../../store', () => ({
  chatSessionStore: {
    activePalId: null,
    isEditMode: false,
    isStopping: false,
  },
  modelStore: {
    activeModel: null,
    activeModelId: 'test-model',
    isStreaming: false,
  },
  palStore: {pals: []},
  uiStore: {colorScheme: 'light', language: 'en'},
  asrStore: {captureState: 'idle'},
  serverStore: {error: null},
  ttsStore: {
    isTTSAvailable: false,
    currentVoice: null,
    autoSpeakEnabled: false,
    playbackState: {mode: 'idle'},
    openSetupSheet: jest.fn(),
    setAutoSpeak: jest.fn(),
  },
}));

jest.mock('../../../assets/icons', () => ({
  ChevronUpIcon: 'ChevronUpIcon',
  VideoRecorderIcon: 'VideoRecorderIcon',
  PlusIcon: 'PlusIcon',
  AtomIcon: 'AtomIcon',
}));

jest.mock('../../ChatCameraSheet', () => ({ChatCameraSheet: () => null}));

jest.mock('../../SendButton/SendButton', () => ({SendButton: 'SendButton'}));
jest.mock('../../StopButton/StopButton', () => ({StopButton: 'StopButton'}));

jest.mock('../../Menu/Menu', () => {
  const ReactNative = require('react-native');
  const MockMenu: any = ({anchor, children, visible}: any) => (
    <ReactNative.View>
      {anchor}
      {visible ? children : null}
    </ReactNative.View>
  );
  MockMenu.Item = ({label, onPress}: any) => (
    <ReactNative.TouchableOpacity
      accessibilityRole="button"
      onPress={onPress}>
      <ReactNative.Text>{label}</ReactNative.Text>
    </ReactNative.TouchableOpacity>
  );
  MockMenu.Separator = () => <ReactNative.View testID="menu-separator" />;
  return {Menu: MockMenu};
});

const mockUser = {id: 'test-user', firstName: 'Test', lastName: 'User'};
const defaultProps = {
  onSendPress: jest.fn(),
  onStopPress: jest.fn(),
  isStopVisible: false,
  sendButtonVisibilityMode: 'editing' as const,
  textInputProps: {},
};

const openComposerMenu = (getByLabelText: (label: string) => any) => {
  fireEvent.press(getByLabelText('Add attachment'));
};

describe('ChatInput reasoning menu', () => {
  beforeEach(() => jest.clearAllMocks());

  it('does not show the reasoning option when disabled by the parent', () => {
    const {queryByText} = render(
      <UserContext.Provider value={mockUser}>
        <ChatInput {...defaultProps} showThinkingToggle={false} />
      </UserContext.Provider>,
    );
    expect(queryByText('Enable thinking mode')).toBeNull();
  });

  it('separates attachments from reasoning in the plus menu', () => {
    const {getByLabelText, getByTestId} = render(
      <UserContext.Provider value={mockUser}>
        <ChatInput {...defaultProps} showImageUpload showThinkingToggle />
      </UserContext.Provider>,
    );
    fireEvent.press(getByLabelText('Add attachment'));
    expect(getByTestId('menu-separator')).toBeTruthy();
  });

  it('shows a Qwen-style reasoning chip while keeping the reasoning action in the plus menu', () => {
    const {getByLabelText, getByText, queryByLabelText} = render(
      <UserContext.Provider value={mockUser}>
        <ChatInput
          {...defaultProps}
          showThinkingToggle
          isThinkingEnabled={false}
          onThinkingToggle={jest.fn()}
        />
      </UserContext.Provider>,
    );
    expect(queryByLabelText(/thinking mode/i)).toBeTruthy();
    openComposerMenu(getByLabelText);
    expect(getByText('Enable thinking mode')).toBeTruthy();
  });

  it('enables reasoning from the inline composer chip', () => {
    const onThinkingToggle = jest.fn();
    const {getByTestId} = render(
      <UserContext.Provider value={mockUser}>
        <ChatInput
          {...defaultProps}
          showThinkingToggle
          isThinkingEnabled={false}
          onThinkingToggle={onThinkingToggle}
        />
      </UserContext.Provider>,
    );
    fireEvent.press(getByTestId('composer-thinking-shortcut'));
    expect(onThinkingToggle).toHaveBeenCalledWith(true);
  });

  it('enables reasoning from the plus menu', () => {
    const onThinkingToggle = jest.fn();
    const {getByLabelText, getByText} = render(
      <UserContext.Provider value={mockUser}>
        <ChatInput
          {...defaultProps}
          showThinkingToggle
          isThinkingEnabled={false}
          onThinkingToggle={onThinkingToggle}
        />
      </UserContext.Provider>,
    );
    openComposerMenu(getByLabelText);
    fireEvent.press(getByText('Enable thinking mode'));
    expect(onThinkingToggle).toHaveBeenCalledWith(true);
  });

  it('disables reasoning from the plus menu', () => {
    const onThinkingToggle = jest.fn();
    const {getByLabelText, getByText} = render(
      <UserContext.Provider value={mockUser}>
        <ChatInput
          {...defaultProps}
          showThinkingToggle
          isThinkingEnabled
          onThinkingToggle={onThinkingToggle}
        />
      </UserContext.Provider>,
    );
    openComposerMenu(getByLabelText);
    fireEvent.press(getByText('Disable thinking mode'));
    expect(onThinkingToggle).toHaveBeenCalledWith(false);
  });

  it('cycles effort rather than toggling for graded-reasoning models', () => {
    const onEffortCycle = jest.fn();
    const onThinkingToggle = jest.fn();
    const {getByLabelText, getByText} = render(
      <UserContext.Provider value={mockUser}>
        <ChatInput
          {...defaultProps}
          showThinkingToggle
          isThinkingEnabled
          onThinkingToggle={onThinkingToggle}
          supportsEffort
          effortValues={['low', 'medium', 'high']}
          reasoningEffort="high"
          onEffortCycle={onEffortCycle}
        />
      </UserContext.Provider>,
    );
    openComposerMenu(getByLabelText);
    fireEvent.press(getByText(/Reasoning effort: High/i));
    expect(onEffortCycle).toHaveBeenCalledTimes(1);
    expect(onThinkingToggle).not.toHaveBeenCalled();
  });

  it('keeps the active effort tier localized in the menu label', () => {
    const {getByLabelText, getByText} = render(
      <UserContext.Provider value={mockUser}>
        <ChatInput
          {...defaultProps}
          showThinkingToggle
          isThinkingEnabled
          supportsEffort
          effortValues={['low', 'medium', 'high']}
          reasoningEffort="high"
          onEffortCycle={jest.fn()}
        />
      </UserContext.Provider>,
    );
    openComposerMenu(getByLabelText);
    expect(getByText(/High/i)).toBeTruthy();
  });

  it('keeps reasoning accessible while generation is running or stop is visible', () => {
    const {getByLabelText, getByText} = render(
      <UserContext.Provider value={mockUser}>
        <ChatInput
          {...defaultProps}
          isStreaming
          isStopVisible
          showThinkingToggle
          onThinkingToggle={jest.fn()}
        />
      </UserContext.Provider>,
    );
    openComposerMenu(getByLabelText);
    expect(getByText('Enable thinking mode')).toBeTruthy();
  });

  it('handles a missing reasoning callback without throwing', () => {
    const {getByLabelText, getByText} = render(
      <UserContext.Provider value={mockUser}>
        <ChatInput {...defaultProps} showThinkingToggle />
      </UserContext.Provider>,
    );
    openComposerMenu(getByLabelText);
    expect(() => fireEvent.press(getByText('Enable thinking mode'))).not.toThrow();
  });
});
