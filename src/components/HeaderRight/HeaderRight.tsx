import React, {useContext} from 'react';
import {Alert, Keyboard, View} from 'react-native';

import {observer} from 'mobx-react';
import {IconButton, useTheme} from 'react-native-paper';

import {
  DotsVerticalIcon,
  DuplicateIcon,
  EditBoxIcon,
  EditIcon,
  SearchIcon,
  ShareIcon,
  TrashIcon,
} from '../../assets/icons';

import {Menu} from '../Menu';
import {styles} from './styles';

import {chatSessionStore, uiStore} from '../../store';

import {L10nContext} from '../../utils';
import {t} from '../../locales';
import {importChatSessions} from '../../utils/importUtils';
import type {MessageType} from '../../utils/types';
import {
  exportChatSession,
  exportChatSessionAsMarkdown,
  exportAllChatSessions,
} from '../../utils/exportUtils';

import {RenameModal} from '../RenameModal/RenameModal';
import {UsageStats} from '../UsageStats/UsageStats';
import {ChatSearchSheet} from '../ChatSearchSheet/ChatSearchSheet';

export const HeaderRight: React.FC = observer(() => {
  const theme = useTheme();
  const [menuVisible, setMenuVisible] = React.useState(false);
  const [renameModalVisible, setRenameModalVisible] = React.useState(false);
  const [searchVisible, setSearchVisible] = React.useState(false);

  const openMenu = () => {
    if (Keyboard.isVisible()) {
      Keyboard.dismiss();
    }
    setMenuVisible(true);
  };
  const closeMenu = () => setMenuVisible(false);
  const l10n = useContext(L10nContext);

  const session = chatSessionStore.sessions.find(
    s => s.id === chatSessionStore.activeSessionId,
  );

  const onPressDelete = () => {
    if (session?.id) {
      Alert.alert(
        l10n.components.headerRight.deleteChatTitle,
        l10n.components.headerRight.deleteChatMessage,
        [
          {
            text: l10n.common.cancel,
            style: 'cancel',
          },
          {
            text: l10n.common.delete,
            style: 'destructive',
            onPress: async () => {
              await chatSessionStore.deleteSession(session.id);
              closeMenu();
            },
          },
        ],
      );
    }
    closeMenu();
  };

  const onPressDuplicate = async () => {
    if (!session?.id) {
      closeMenu();
      return;
    }
    try {
      await chatSessionStore.duplicateSession(session.id);
    } catch (error) {
      console.error('Error duplicating current session:', error);
      Alert.alert(
        l10n.common.error,
        uiStore.language === 'ru'
          ? 'Не удалось создать копию чата. Попробуй ещё раз.'
          : 'Could not duplicate this chat. Please try again.',
      );
    } finally {
      closeMenu();
    }
  };

  const onPressRename = () => {
    setRenameModalVisible(true);
    closeMenu();
  };

  const onPressExportCurrentSession = async () => {
    if (session?.id) {
      try {
        await exportChatSession(session.id);
      } catch (error) {
        console.error('Error exporting current session:', error);
        Alert.alert(
          l10n.common.error,
          uiStore.language === 'ru'
            ? 'Не удалось экспортировать текущий чат.'
            : 'Could not export the current chat.',
        );
      }
    }
    closeMenu();
  };

  const onPressExportCurrentSessionAsMarkdown = async () => {
    if (session?.id) {
      try {
        await exportChatSessionAsMarkdown(session.id);
      } catch (error) {
        console.error('Error exporting current session as markdown:', error);
        Alert.alert('Export Error', 'Failed to export the current session.');
      }
    }
    closeMenu();
  };

  const onPressExportAllSessions = async () => {
    try {
      await exportAllChatSessions();
    } catch (error) {
      console.error('Error exporting all sessions:', error);
      Alert.alert(
        l10n.common.error,
        uiStore.language === 'ru'
          ? 'Не удалось экспортировать историю чатов.'
          : 'Could not export chat history.',
      );
    }
    closeMenu();
  };

  const onPressImportSessions = async () => {
    try {
      const count = await importChatSessions();
      if (count > 0) {
        Alert.alert(
          uiStore.language === 'ru' ? 'Импорт завершён' : 'Import complete',
          t(l10n.settings.importSuccess, {count: count.toString()}),
        );
        // Refresh the chat sessions
        await chatSessionStore.loadSessionList();
      }
    } catch (error) {
      console.error('Error importing sessions:', error);
      Alert.alert(l10n.common.error, l10n.settings.importError);
    }
    closeMenu();
  };

  return (
    <View style={styles.headerRightContainer}>
      {uiStore.displayMemUsage && <UsageStats width={40} height={20} />}
      <IconButton
        icon={() => <EditBoxIcon stroke={theme.colors.onSurfaceVariant} />}
        size={22}
        testID="reset-button"
        accessibilityRole="button"
        accessibilityLabel={uiStore.language === 'ru' ? 'Новый чат' : 'New chat'}
        style={[
          styles.chatBtn,
          {
            backgroundColor: theme.colors.surfaceVariant,
            borderColor: theme.colors.outlineVariant,
          },
        ]}
        onPress={() => {
          chatSessionStore.resetActiveSession();
        }}
      />
      <Menu
        visible={menuVisible}
        onDismiss={closeMenu}
        anchorPosition="bottom"
        anchor={
          <IconButton
            icon={() => <DotsVerticalIcon fill={theme.colors.onSurfaceVariant} />}
            size={22}
            accessibilityRole="button"
            accessibilityLabel={uiStore.language === 'ru' ? 'Дополнительные действия' : 'More actions'}
            style={[
              styles.menuBtn,
              {
                backgroundColor: theme.colors.surfaceVariant,
                borderColor: theme.colors.outlineVariant,
              },
            ]}
            onPress={openMenu}
            testID="menu-button"
          />
        }>
        <Menu.Item
          onPress={() => {
            setSearchVisible(true);
            closeMenu();
          }}
          label={l10n.components.headerRight.findInChat}
          leadingIcon={() => <SearchIcon stroke={theme.colors.primary} />}
        />
        {session?.id && (
          <>
            <Menu.Separator />
            <Menu.Item
              onPress={onPressDuplicate}
              label={l10n.components.headerRight.duplicateChatHistory}
              leadingIcon={() => (
                <DuplicateIcon stroke={theme.colors.primary} />
              )}
            />
            <Menu.Item
              onPress={onPressRename}
              label={l10n.common.rename}
              leadingIcon={() => <EditIcon stroke={theme.colors.primary} />}
            />
            <Menu.Item
              onPress={onPressDelete}
              label={l10n.common.delete}
              labelStyle={{color: theme.colors.error}}
              leadingIcon={() => <TrashIcon stroke={theme.colors.error} />}
            />
            {/* <Menu.Separator />
            <Menu.Item
              onPress={() => {}}
              label={l10n.components.headerRight.makeChatTemporary}
              leadingIcon={() => (
                <ClockFastForwardIcon stroke={theme.colors.primary} />
              )}
            /> */}
          </>
        )}
        <Menu.Item
          submenu={[
            <Menu.Item
              disabled={!session?.id}
              key="export-current"
              onPress={onPressExportCurrentSession}
              label={l10n.components.headerRight.exportCurrentSession}
            />,
            <Menu.Item
              disabled={!session?.id}
              key="export-current-markdown"
              onPress={onPressExportCurrentSessionAsMarkdown}
              label={l10n.components.headerRight.exportCurrentSessionMarkdown}
            />,
            <Menu.Item
              key="export-all"
              onPress={onPressExportAllSessions}
              label={l10n.components.headerRight.exportAllSessions}
            />,
            <Menu.Item
              key="import"
              onPress={onPressImportSessions}
              label={l10n.components.headerRight.importSessions}
            />,
          ]}
          label={l10n.components.headerRight.export}
          leadingIcon={() => <ShareIcon stroke={theme.colors.primary} />}
        />
      </Menu>
      <ChatSearchSheet
        messages={(session?.messages ?? []) as MessageType.Any[]}
        isVisible={searchVisible}
        onClose={() => setSearchVisible(false)}
      />
      {session && (
        <RenameModal
          visible={renameModalVisible}
          onClose={() => setRenameModalVisible(false)}
          session={session}
        />
      )}
    </View>
  );
});
