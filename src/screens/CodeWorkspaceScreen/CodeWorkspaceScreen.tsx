import React, {useCallback, useRef, useState} from 'react';
import {ActivityIndicator, StyleSheet, Text, View} from 'react-native';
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

  return <ChatScreen />;
});

const styles = StyleSheet.create({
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
