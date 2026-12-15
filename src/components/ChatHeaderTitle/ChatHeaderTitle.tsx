import React, {useContext} from 'react';
import {View} from 'react-native';
import {observer} from 'mobx-react';
import {Text} from 'react-native-paper';

import {styles} from './styles';
import {chatSessionStore, modelStore, palStore} from '../../store';
import {L10nContext} from '../../utils';
import {OndrixLogo} from '../../assets/icons';

export const ChatHeaderTitle: React.FC = observer(() => {
  const l10n = useContext(L10nContext);
  const activeSessionId = chatSessionStore.activeSessionId;
  const activeSession = chatSessionStore.sessions.find(
    session => session.id === activeSessionId,
  );
  const activePalId = activeSession?.activePalId ?? chatSessionStore.newChatPalId;
  const activePal = activePalId
    ? palStore.pals.find(pal => pal.id === activePalId)
    : undefined;
  const activeModel = modelStore.activeModel;
  const isCodeWorkspace = activePal?.name === 'Ondrix Code';

  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <OndrixLogo width={22} height={22} accessibilityLabel="Ondrix" accessibilityRole="image" />
        <Text numberOfLines={1} style={styles.title}>
          {activeSession?.title ||
            (isCodeWorkspace
              ? 'Ondrix Code'
              : l10n.components.chatHeaderTitle.defaultTitle)}
        </Text>
      {activeModel?.name && (
        <Text numberOfLines={1} style={styles.subtitle}>
          {activeModel?.name}
        </Text>
      )}
    </View>
  );
});
