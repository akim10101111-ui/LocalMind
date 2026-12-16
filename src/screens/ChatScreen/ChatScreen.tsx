import React, {useRef, ReactNode, useState} from 'react';
import {StyleSheet, View} from 'react-native';

import {observer} from 'mobx-react';
import {runInAction} from 'mobx';

import {Bubble} from '../../components/Bubble/Bubble';
import {ChatView} from '../../components/ChatView/ChatView';
import {ErrorSnackbar} from '../../components/ErrorSnackbar/ErrorSnackbar';

import {useChatSession} from '../../hooks';
import {usePendingMessage} from '../../hooks/useDeepLinking';

import {
  modelStore,
  chatSessionStore,
  palStore,
  serverStore,
  uiStore,
} from '../../store';
import {hasVideoCapability} from '../../utils/pal-capabilities';

import {L10nContext} from '../../utils';
import {
  clampEffort,
  resolveReasoningCapability,
} from '../../utils/reasoningCapability';
import {MessageType} from '../../utils/types';
import {user, assistant} from '../../utils/chat';

import {VideoPalScreen} from './VideoPalScreen';

const renderBubble = ({
  child,
  message,
  nextMessageInGroup,
}: {
  child: ReactNode;
  message: MessageType.Any;
  nextMessageInGroup: boolean;
}) => (
  <Bubble
    child={child}
    message={message}
    nextMessageInGroup={nextMessageInGroup}
  />
);

type ChatScreenProps = {
  route?: {params?: {qwenPrompt?: string; qwenRequestId?: number}};
};

export const ChatScreen: React.FC<ChatScreenProps> = observer(({route}) => {
  const currentMessageInfo = useRef<{
    createdAt: number;
    id: string;
    sessionId: string;
  } | null>(null);
  const l10n = React.useContext(L10nContext);
  const [shortcutText, setShortcutText] = useState<string | undefined>();
  const routePrompt = route?.params?.qwenPrompt;
  const routePromptId = route?.params?.qwenRequestId;

  React.useEffect(() => {
    if (routePrompt?.trim()) setShortcutText(routePrompt);
  }, [routePrompt, routePromptId]);


  const activePalId = chatSessionStore.activePalId;
  const activePal = activePalId
    ? palStore.pals.find(p => p.id === activePalId)
    : undefined;

  // Give new chats the built-in Ondrix profile by default so connected tools
  // are available. Never override an existing session or a selected Code Pal.
  React.useEffect(() => {
    if (activePalId) {
      return;
    }
    let mounted = true;
    void palStore.ready
      .then(async () => {
        if (!mounted || chatSessionStore.activePalId) {
          return;
        }
        const defaultPal = palStore.pals.find(
          pal =>
            (pal.name === 'Ondrix' || pal.name === 'SoRa' || pal.name === 'Pip') &&
            pal.source === 'local',
        );
        if (defaultPal) {
          await chatSessionStore.setActivePal(defaultPal.id);
        }
      })
      .catch(error => {
        console.warn('[Ondrix] Could not select the default assistant:', error);
      });
    return () => {
      mounted = false;
    };
  }, [activePalId]);
  const isVideoPal = activePal && hasVideoCapability(activePal);

  const {handleSendPress, handleStopPress} = useChatSession(
    currentMessageInfo,
    user,
    assistant,
  );

  // Handle deep linking for message prefill
  const {pendingMessage, clearPendingMessage} = usePendingMessage();

  const handleInitialTextConsumed = React.useCallback(() => {
    clearPendingMessage();
    setShortcutText(undefined);
  }, [clearPendingMessage]);

  // Resolver is the single source of truth for reasoning capability.
  // Pill is reachable whenever the model is not known to be non-reasoning
  // (fail-open on 'unknown' so remote + missed-local models are reachable).
  const reasoningCapability = resolveReasoningCapability(
    modelStore.activeModel,
    serverStore.remoteReasoning,
  );
  const thinkingSupported =
    !!modelStore.activeModel && reasoningCapability.isReasoning !== 'no';

  const [thinkingEnabled, setThinkingEnabled] = useState(false);
  const [storedEffort, setStoredEffort] = useState<string | undefined>(
    undefined,
  );
  const reasoningEffort = clampEffort(
    storedEffort,
    reasoningCapability.effortValues,
  );
  const activeSession = chatSessionStore.sessions.find(
    s => s.id === chatSessionStore.activeSessionId,
  );
  React.useEffect(() => {
    let cancelled = false;
    chatSessionStore
      .getCurrentCompletionSettings()
      .then(settings => {
        if (!cancelled) {
          setThinkingEnabled(settings.enable_thinking ?? false);
          setStoredEffort(settings.reasoning?.effort);
        }
      })
      .catch(error => {
        if (!cancelled) {
          console.warn('[SoRa] Could not restore reasoning preference:', error);
        }
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    chatSessionStore.activeSessionId,
    activeSession?.settingsSource,
    activeSession?.completionSettings,
    chatSessionStore.newChatCompletionSettings,
    chatSessionStore.newChatThinkingOverride,
    chatSessionStore.newChatReasoningEffort,
    activePalId,
  ]);

  // Tool-compatibility one-time banner: when the active Pal declares
  // tools but the loaded model's jinja metadata signals no tool support
  // in any of its slots (see below), surface an inline warning.
  // Persisted per model id so the warning fires at most once.
  React.useEffect(() => {
    const palDeclaresTools =
      activePal?.pact?.talents !== undefined &&
      activePal.pact.talents.length > 0;
    if (!palDeclaresTools) {
      return;
    }
    const model = (modelStore.context as any)?.model;
    const modelId = modelStore.activeModelId;
    if (!model || !modelId) {
      return;
    }
    // Tool support surfaces in four independent places in llama.rn's
    // jinja metadata: defaultCaps.tools/toolCalls (model declares it
    // inline in the default template — Ministral, Llama 3.x, etc.) or
    // toolUse/toolUseCaps (separate tool-use template — Qwen3, etc.).
    // Any one is sufficient; only warn when all four are absent.
    const jinja = model.chatTemplates?.jinja;
    const hasToolSupport =
      !!jinja?.defaultCaps?.tools ||
      !!jinja?.defaultCaps?.toolCalls ||
      !!jinja?.toolUse ||
      !!jinja?.toolUseCaps;
    if (hasToolSupport) {
      return;
    }
    if (uiStore.hasWarnedToolCompat(modelId)) {
      return;
    }
    uiStore.setChatWarning({
      code: 'unknown',
      message: l10n.chat.toolCompatWarning,
      context: 'chat',
      recoverable: true,
      severity: 'warning',
      metadata: {modelId},
    });
    uiStore.markToolCompatWarned(modelId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePalId, modelStore.activeModelId, modelStore.context]);

  // Persist the on/off intent (and optional effort) onto both the local
  // enable_thinking flag and the reasoning carrier so the remote wire path
  // (the profile in src/api/servers/) and the local hook both see it.
  // Preserves pal overrides. No active session: stage on the new-chat
  // override field — the resolver applies it as the last layer and session
  // creation bakes it in, without touching newChatCompletionSettings.
  const persistReasoning = async (enabled: boolean, effort?: string) => {
    const currentSession = chatSessionStore.sessions.find(
      s => s.id === chatSessionStore.activeSessionId,
    );
    if (currentSession) {
      const resolvedSettings =
        await chatSessionStore.getCurrentCompletionSettings();
      await chatSessionStore.updateSessionCompletionSettings({
        ...resolvedSettings,
        enable_thinking: enabled,
        reasoning: {enabled, effort},
      });
    } else {
      runInAction(() => {
        chatSessionStore.newChatThinkingOverride = enabled;
        chatSessionStore.newChatReasoningEffort = effort;
      });
    }
  };

  // Simple on/off pill (effortless models): carries the on/off intent on the
  // reasoning carrier (effort undefined) so remote OFF is not a no-op.
  const handleThinkingToggle = async (enabled: boolean) => {
    const previousEnabled = thinkingEnabled;
    const previousEffort = storedEffort;
    setThinkingEnabled(enabled);
    setStoredEffort(undefined);
    try {
      await persistReasoning(enabled);
    } catch (error) {
      setThinkingEnabled(previousEnabled);
      setStoredEffort(previousEffort);
      console.warn('[SoRa] Could not save reasoning preference:', error);
    }
  };

  // Graded pill cycle: off -> values[0] -> ... -> values[n] -> off.
  const handleEffortCycle = async () => {
    const values = reasoningCapability.effortValues;
    if (values.length === 0) {
      return;
    }
    let nextEnabled: boolean;
    let nextEffort: string | undefined;
    if (!thinkingEnabled) {
      nextEnabled = true;
      nextEffort = values[0];
    } else {
      const idx = reasoningEffort ? values.indexOf(reasoningEffort) : -1;
      if (idx < 0 || idx >= values.length - 1) {
        nextEnabled = false;
        nextEffort = undefined;
      } else {
        nextEnabled = true;
        nextEffort = values[idx + 1];
      }
    }
    const previousEnabled = thinkingEnabled;
    const previousEffort = storedEffort;
    setThinkingEnabled(nextEnabled);
    setStoredEffort(nextEffort);
    try {
      await persistReasoning(nextEnabled, nextEffort);
    } catch (error) {
      setThinkingEnabled(previousEnabled);
      setStoredEffort(previousEffort);
      console.warn('[SoRa] Could not save reasoning preference:', error);
    }
  };

  // If the active pal is a video pal, show the video pal screen
  if (isVideoPal) {
    return <VideoPalScreen activePal={activePal} />;
  }

  // Regular chat view
  return (
    <>
      <View style={styles.chat}>
        <ChatView
          enableAnimation
          renderBubble={renderBubble}
          messages={chatSessionStore.currentSessionMessages}
          activePal={activePal}
          onSendPress={handleSendPress}
          onStopPress={handleStopPress}
          user={user}
          isStopVisible={modelStore.inferencing}
          isStreaming={modelStore.isStreaming}
          sendButtonVisibilityMode="editing"
          showImageUpload={true}
          initialInputText={pendingMessage || shortcutText || undefined}
          onInitialTextConsumed={handleInitialTextConsumed}
          onPromptShortcut={setShortcutText}
          inputProps={{
            showThinkingToggle: thinkingSupported,
            isThinkingEnabled: thinkingEnabled,
            onThinkingToggle: handleThinkingToggle,
            supportsEffort: reasoningCapability.supportsEffort,
            effortValues: reasoningCapability.effortValues,
            reasoningEffort,
            onEffortCycle: handleEffortCycle,
          }}
          textInputProps={{
            placeholder: !modelStore.engine
              ? modelStore.isContextLoading
                ? l10n.chat.loadingModel
                : l10n.chat.modelNotLoaded
              : l10n.chat.typeYourMessage,
          }}
        />
      </View>
      {uiStore.chatWarning && (
        <ErrorSnackbar
          error={uiStore.chatWarning}
          onDismiss={() => uiStore.clearChatWarning()}
        />
      )}
      {modelStore.modelLoadError && (
        <ErrorSnackbar
          error={modelStore.modelLoadError}
          onDismiss={() => modelStore.clearModelLoadError()}
        />
      )}
    </>
  );
});

const styles = StyleSheet.create({
  chat: {
    flex: 1,
  },
});
