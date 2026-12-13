import React, {useCallback, useRef, useState} from 'react';
import {ActivityIndicator, StyleSheet, Text, View} from 'react-native';
import {Icon} from 'react-native-paper';
import {useFocusEffect} from '@react-navigation/native';
import {observer} from 'mobx-react';

import {useTheme} from '../../hooks';
import {chatSessionStore, palStore, uiStore} from '../../store';
import {ChatScreen} from '../ChatScreen/ChatScreen';

interface SavedChatContext {
  sessionId: string | null;
  newChatPalId: string | undefined;
}

/**
 * Code mode uses the regular, persisted chat pipeline but switches its new
 * conversations to the Ondrix Code profile. On leaving the route, the
 * previous chat context is restored so the normal chat does not inherit the
 * coding profile by accident.
 */
export const CodeWorkspaceScreen: React.FC = observer(() => {
  const theme = useTheme();
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const codePalId = useRef<string | null>(null);
  const codeSessionId = useRef<string | null>(null);
  const previousContext = useRef<SavedChatContext | null>(null);
  const isRu = uiStore.language === 'ru';

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const activateCodeWorkspace = async () => {
        await palStore.ready;
        const codePal = palStore.pals.find(
          pal => pal.name === 'Ondrix Code' && pal.source === 'local',
        );
        if (!codePal) {
          throw new Error('Ondrix Code profile was not initialized');
        }
        if (!active) {
          return;
        }

        codePalId.current = codePal.id;
        const currentSession = chatSessionStore.sessions.find(
          session => session.id === chatSessionStore.activeSessionId,
        );
        const alreadyInCode =
          currentSession?.activePalId === codePal.id ||
          (!chatSessionStore.activeSessionId &&
            chatSessionStore.newChatPalId === codePal.id);

        if (!alreadyInCode && previousContext.current === null) {
          previousContext.current = {
            sessionId: chatSessionStore.activeSessionId,
            newChatPalId: chatSessionStore.newChatPalId,
          };
        }

        if (!alreadyInCode) {
          const savedCodeSession = codeSessionId.current
            ? chatSessionStore.sessions.find(
                session => session.id === codeSessionId.current,
              )
            : undefined;
          if (savedCodeSession) {
            await chatSessionStore.setActiveSession(savedCodeSession.id);
          } else {
            chatSessionStore.resetActiveSession();
            await chatSessionStore.setActivePal(codePal.id);
          }
        }

        if (active) {
          setError(false);
          setReady(true);
        }
      };

      activateCodeWorkspace().catch(errorValue => {
        console.warn('[Ondrix Code] Could not open coding workspace:', errorValue);
        if (active) {
          setError(true);
          setReady(false);
        }
      });

      return () => {
        active = false;
        setReady(false);

        const activeId = chatSessionStore.activeSessionId;
        const activeSession = chatSessionStore.sessions.find(
          session => session.id === activeId,
        );
        const isCurrentCodeSession =
          activeSession?.activePalId === codePalId.current;
        const isUncreatedCodeChat =
          !activeId && chatSessionStore.newChatPalId === codePalId.current;

        if (isCurrentCodeSession && activeId) {
          codeSessionId.current = activeId;
        }

        if (isCurrentCodeSession || isUncreatedCodeChat) {
          const saved = previousContext.current;
          previousContext.current = null;
          // If Code was opened directly from its own history, preserve that
          // selected conversation instead of resetting it on route exit.
          if (saved) {
            chatSessionStore.resetActiveSession();
            if (
              saved.sessionId &&
              chatSessionStore.sessions.some(
                session => session.id === saved.sessionId,
              )
            ) {
              void chatSessionStore.setActiveSession(saved.sessionId);
            } else {
              void chatSessionStore.setActivePal(saved.newChatPalId);
            }
          }
        } else {
          // A history row was selected while the drawer was open. Respect that
          // explicit selection instead of restoring the previous chat.
          previousContext.current = null;
        }
      };
    }, []),
  );

  if (error) {
    return (
      <View style={[styles.state, {backgroundColor: theme.colors.background}]}>
        <Text style={[styles.stateTitle, {color: theme.colors.onSurface}]}>
          {isRu ? 'Code-раздел недоступен' : 'Code workspace unavailable'}
        </Text>
        <Text style={[styles.stateCopy, {color: theme.colors.onSurfaceVariant}]}>
          {isRu
            ? 'Не удалось подготовить профиль разработчика. Перезапусти приложение и попробуй снова.'
            : 'The coding profile could not be prepared. Restart the app and try again.'}
        </Text>
      </View>
    );
  }

  if (!ready) {
    return (
      <View style={[styles.state, {backgroundColor: theme.colors.background}]}>
        <ActivityIndicator color={theme.colors.onSurface} />
        <Text style={[styles.stateCopy, {color: theme.colors.onSurfaceVariant}]}>
          {isRu ? 'Открываем Ondrix Code…' : 'Opening Ondrix Code…'}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.workspace} testID="ondrix-code-workspace">
      <View style={styles.workspaceHeader}>
        <View style={styles.workspaceIcon}>
          <Icon source="code-braces" size={21} color={theme.colors.onSurface} />
        </View>
        <View style={styles.workspaceCopy}>
          <Text style={styles.workspaceTitle}>Ondrix Code</Text>
          <Text style={styles.workspaceDescription}>
            {isRu
              ? 'Сайты из нескольких файлов · предпросмотр в чате'
              : 'Multi-file websites · preview right in chat'}
          </Text>
        </View>
        <View style={styles.previewBadge}>
          <Icon source="eye-outline" size={13} color={theme.colors.onSurface} />
          <Text style={styles.previewBadgeText}>PREVIEW</Text>
        </View>
      </View>
      <View style={styles.chatArea}>
        <ChatScreen />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  workspace: {
    flex: 1,
    backgroundColor: '#090909',
  },
  workspaceHeader: {
    minHeight: 66,
    marginHorizontal: 12,
    marginTop: 8,
    marginBottom: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 17,
    backgroundColor: '#141414',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#303030',
  },
  workspaceIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#202020',
  },
  workspaceCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  workspaceTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  workspaceDescription: {
    color: '#A3A3A3',
    fontSize: 10,
    lineHeight: 14,
  },
  previewBadge: {
    minHeight: 27,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 9,
    backgroundColor: '#222222',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#3A3A3A',
  },
  previewBadgeText: {
    color: '#E8E8E8',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  chatArea: {
    flex: 1,
    minHeight: 0,
  },
  state: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 12,
  },
  stateTitle: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  stateCopy: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
});
