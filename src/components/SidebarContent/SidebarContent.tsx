import React, {useContext, useEffect, useState} from 'react';
import {View, Alert, SectionList, TextInput} from 'react-native';
import {MotionTouchableOpacity as TouchableOpacity} from '../ui/primitives/MotionTouchableOpacity';
import {observer} from 'mobx-react';
import {Divider, Icon, Text} from 'react-native-paper';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {DrawerContentComponentProps, useDrawerStatus} from '@react-navigation/drawer';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {useTheme} from '../../hooks';
import {createStyles} from './styles';
import {chatSessionStore, palStore, SessionMetaData, uiStore} from '../../store';
import {Menu} from '../Menu/Menu';
import {RenameModal} from '../RenameModal/RenameModal';
import {Checkbox} from '../Checkbox/Checkbox';
import {
  EditIcon,
  PlusIcon,
  SettingsIcon,
  ShareIcon,
  StarIcon,
  TrashIcon,
  SearchIcon,
} from '../../assets/icons';
import {L10nContext} from '../../utils';
import {t} from '../../locales';
import {ROUTES} from '../../utils/navigationConstants';
import {exportChatSession} from '../../utils/exportUtils';
import {HistorySearchSheet} from '../HistorySearchSheet/HistorySearchSheet';

// Session item props interface
const EMPTY_MENU_POSITION = Object.freeze({x: 0, y: 0});

interface SessionItemProps {
  session: SessionMetaData;
  isActive: boolean;
  isPinned: boolean;
  onPress: (sessionId: string) => void;
  onLongPress: (sessionId: string, event: any) => void;
  menuVisible: boolean;
  menuPosition: {x: number; y: number};
  onMenuDismiss: () => void;
  onPressPin: (sessionId: string) => void;
  onPressRename: (session: SessionMetaData) => void;
  onPressDelete: (sessionId: string) => void;
  onPressExport: (sessionId: string) => void;
  onPressSelect: (sessionId: string) => void;
  isSelectionMode: boolean;
  isSelected: boolean;
  onToggleSelection: (sessionId: string) => void;
  theme: any;
  styles: any;
  l10n: any;
}

// Memoized session item component
const SessionItem = React.memo<SessionItemProps>(
  ({
    session,
    isActive,
    isPinned,
    onPress,
    onLongPress,
    menuVisible,
    menuPosition,
    onMenuDismiss,
    onPressPin,
    onPressRename,
    onPressDelete,
    onPressExport,
    onPressSelect,
    isSelectionMode,
    isSelected,
    onToggleSelection,
    theme,
    styles,
    l10n,
  }) => {
    const handlePress = () => {
      if (isSelectionMode) {
        onToggleSelection(session.id);
      } else {
        onPress(session.id);
      }
    };

    const handleLongPress = (event: any) => {
      if (!isSelectionMode) {
        onLongPress(session.id, event);
      }
    };
    const sessionTitle = session.title?.trim() || l10n.chat.contextNewChat;

    return (
      <View style={styles.sessionItemContainer}>
        {isSelectionMode && (
          <View style={styles.sessionCheckbox}>
            <Checkbox
              checked={isSelected}
              onPress={() => onToggleSelection(session.id)}
              testID={`checkbox-${session.id}`}
            />
          </View>
        )}
        <TouchableOpacity
          onPress={handlePress}
          onLongPress={handleLongPress}
          activeOpacity={0.76}
          accessibilityRole="button"
          accessibilityLabel={sessionTitle}
          style={styles.sessionTouchable}>
          <View
            style={[
              styles.sessionDrawerItem,
              isActive && styles.sessionDrawerItemActive,
            ]}>
            <Text
              numberOfLines={2}
              ellipsizeMode="tail"
              style={styles.sessionTitle}
              testID={`sidebar-session-title-${session.id}`}>
              {sessionTitle}
            </Text>
            {isPinned ? (
              <View style={styles.sessionPinIcon}>
                <StarIcon
                  width={14}
                  height={14}
                  fill={theme.colors.primary}
                />
              </View>
            ) : null}
          </View>
        </TouchableOpacity>
        {!isSelectionMode && (
          <Menu
            visible={menuVisible}
            onDismiss={onMenuDismiss}
            anchor={menuPosition}
            style={styles.menu}
            contentStyle={{}}
            anchorPosition="bottom">
            <Menu.Item
              testID={`session-pin-${session.id}`}
              onPress={() => {
                onPressPin(session.id);
                onMenuDismiss();
              }}
              label={
                isPinned
                  ? l10n.components.sidebarContent.unpin
                  : l10n.components.sidebarContent.pin
              }
              leadingIcon={() => (
                <StarIcon
                  width={20}
                  height={20}
                  // star.svg is stroke-only and .svgrrc binds that stroke to the
                  // fill prop, so fill='none' paints nothing. Omitting fill is
                  // what yields an outline; no test can catch this (svg is mocked).
                  {...(isPinned
                    ? {fill: theme.colors.primary}
                    : {stroke: theme.colors.primary})}
                />
              )}
            />
            <Divider style={styles.menuDivider} />
            <Menu.Item
              onPress={() => {
                onPressRename(session);
                onMenuDismiss();
              }}
              label={l10n.common.rename}
              leadingIcon={() => <EditIcon stroke={theme.colors.primary} />}
            />
            <Menu.Item
              onPress={() => {
                onPressExport(session.id);
                onMenuDismiss();
              }}
              label={l10n.common.export}
              leadingIcon={() => <ShareIcon stroke={theme.colors.primary} />}
            />
            <Menu.Item
              onPress={() => {
                onPressDelete(session.id);
                onMenuDismiss();
              }}
              label={l10n.common.delete}
              labelStyle={{color: theme.colors.error}}
              leadingIcon={() => <TrashIcon stroke={theme.colors.error} />}
            />
            <Divider style={styles.menuDivider} />
            <Menu.Item
              onPress={() => {
                onPressSelect(session.id);
                onMenuDismiss();
              }}
              label={`${l10n.components.sidebarContent.select}...`}
            />
          </Menu>
        )}
      </View>
    );
  },
);

SessionItem.displayName = 'SessionItem';

// Selection mode header component
interface SelectionModeHeaderProps {
  selectedCount: number;
  onCancel: () => void;
  onExport: () => void;
  onDelete: () => void;
  l10n: any;
  theme: any;
  styles: any;
}

const SelectionModeHeader: React.FC<SelectionModeHeaderProps> = ({
  selectedCount,
  onCancel,
  onExport,
  onDelete,
  l10n,
  theme,
  styles,
}) => {
  return (
    <View style={styles.selectionModeHeader}>
      <TouchableOpacity onPress={onCancel} testID="cancel-selection-button">
        <Text style={{color: theme.colors.primary}}>{l10n.common.cancel}</Text>
      </TouchableOpacity>

      <Text style={styles.selectedCountText}>
        {t(l10n.components.sidebarContent.nSelected, {
          count: selectedCount.toString(),
        })}
      </Text>

      <View style={styles.headerActions}>
        <TouchableOpacity
          onPress={onExport}
          disabled={selectedCount === 0}
          style={[
            styles.headerActionButton,
            selectedCount === 0 && styles.headerActionButtonDisabled,
          ]}
          testID="bulk-export-button">
          <ShareIcon
            stroke={
              selectedCount === 0
                ? theme.colors.onSurfaceDisabled
                : theme.colors.primary
            }
          />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onDelete}
          disabled={selectedCount === 0}
          style={[
            styles.headerActionButton,
            selectedCount === 0 && styles.headerActionButtonDisabled,
          ]}
          testID="bulk-delete-button">
          <TrashIcon
            stroke={
              selectedCount === 0
                ? theme.colors.onSurfaceDisabled
                : theme.colors.error
            }
          />
        </TouchableOpacity>
      </View>
    </View>
  );
};

SelectionModeHeader.displayName = 'SelectionModeHeader';

// Select all row component
interface SelectAllRowProps {
  allSelected: boolean;
  onToggle: () => void;
  l10n: any;
  styles: any;
}

const SelectAllRow: React.FC<SelectAllRowProps> = ({
  allSelected,
  onToggle,
  l10n,
  styles,
}) => {
  return (
    <TouchableOpacity
      onPress={onToggle}
      style={styles.selectAllRow}
      testID="select-all-row">
      <View style={styles.selectAllCheckbox}>
        <Checkbox checked={allSelected} onPress={onToggle} />
      </View>
      <Text style={styles.selectAllText}>
        {l10n.components.sidebarContent.selectAll}
      </Text>
    </TouchableOpacity>
  );
};

SelectAllRow.displayName = 'SelectAllRow';

export const SidebarContent: React.FC<DrawerContentComponentProps> = observer(
  props => {
    const [menuVisible, setMenuVisible] = useState<string | null>(null);
    const [menuPosition, setMenuPosition] = useState({x: 0, y: 0});
    const [sessionToRename, setSessionToRename] =
      useState<SessionMetaData | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [isHistorySearchVisible, setIsHistorySearchVisible] = useState(false);

    const theme = useTheme();
    const styles = React.useMemo(() => createStyles(theme), [theme]);
    const l10n = useContext(L10nContext);
    const insets = useSafeAreaInsets();
    const drawerStatus = useDrawerStatus();
    const [pendingRoute, setPendingRoute] = useState<string | null>(null);

    useEffect(() => {
      if (drawerStatus === 'closed' && pendingRoute) {
        setPendingRoute(null);
        props.navigation.navigate(pendingRoute);
      }
    }, [drawerStatus, pendingRoute, props.navigation]);
    // Search the recent chat list without changing saved session metadata.
    // Defer expensive section filtering while keystrokes are arriving. This keeps
    // the drawer/input responsive when the archive contains many saved chats.
    const deferredSearchQuery = React.useDeferredValue(searchQuery);
    const normalizedSearch = deferredSearchQuery.trim().toLocaleLowerCase();
    const sections = Object.entries(chatSessionStore.groupedSessions)
      .map(([dateLabel, sessions]) => ({
        title: dateLabel,
        data: normalizedSearch
          ? sessions.filter(session =>
              String(session.title ?? '').toLocaleLowerCase().includes(normalizedSearch),
            )
          : sessions,
      }))
      .filter(section => section.data.length > 0);

    useEffect(() => {
      chatSessionStore.loadSessionList();

      // Set localized date group names whenever the component mounts
      chatSessionStore.setDateGroupNames(
        l10n.components.sidebarContent.dateGroups,
      );
    }, [l10n.components.sidebarContent.dateGroups]);

    const openMenu = React.useCallback((sessionId: string, event: any) => {
      const {nativeEvent} = event;
      setMenuPosition({x: nativeEvent.pageX, y: nativeEvent.pageY});
      setMenuVisible(sessionId);
    }, []);

    const closeMenu = React.useCallback(() => {
      setMenuVisible(null);
    }, []);

    // Finish closing the drawer before mounting the destination screen.
    // This keeps the drawer animation and screen transition from competing.
    const navigateTo = React.useCallback(
      (route: string) => {
        setPendingRoute(route);
        props.navigation.closeDrawer();
      },
      [props.navigation],
    );

    const handleSessionPress = React.useCallback(
      async (sessionId: string) => {
        await chatSessionStore.setActiveSession(sessionId);
        navigateTo(ROUTES.CHAT);
      },
      [navigateTo],
    );

    const handleSessionLongPress = React.useCallback(
      (sessionId: string, event: any) => {
        openMenu(sessionId, event);
      },
      [openMenu],
    );

    const handleHistorySearchSelect = React.useCallback(
      async (sessionId: string) => {
        await chatSessionStore.setActiveSession(sessionId);
        navigateTo(ROUTES.CHAT);
      },
      [navigateTo],
    );

    const handlePressRename = React.useCallback(
      (session: SessionMetaData) => {
        setSessionToRename(session);
        closeMenu();
      },
      [closeMenu],
    );

    const onPressDelete = React.useCallback(
      (sessionId: string) => {
        if (sessionId) {
          Alert.alert(
            l10n.components.sidebarContent.deleteChatTitle,
            l10n.components.sidebarContent.deleteChatMessage,
            [
              {
                text: l10n.common.cancel,
                style: 'cancel',
              },
              {
                text: l10n.common.delete,
                style: 'destructive',
                onPress: async () => {
                  // deleteSession resets the active chat only when this is
                  // the session being removed; unrelated chats stay open.
                  await chatSessionStore.deleteSession(sessionId);
                  closeMenu();
                },
              },
            ],
          );
        }
      },
      [l10n, closeMenu],
    );

    const handlePressPin = React.useCallback(async (sessionId: string) => {
      await chatSessionStore.togglePinSession(sessionId);
    }, []);

    const handlePressExport = React.useCallback(
      async (sessionId: string) => {
        try {
          await exportChatSession(sessionId);
        } catch {
          Alert.alert(
            l10n.common.error,
            l10n.components.sidebarContent.exportError,
          );
        }
      },
      [l10n],
    );

    const handlePressSelect = React.useCallback(
      (sessionId: string) => {
        chatSessionStore.enterSelectionMode(sessionId);
        closeMenu();
      },
      [closeMenu],
    );

    const handleExitSelectionMode = React.useCallback(() => {
      chatSessionStore.exitSelectionMode();
    }, []);

    const handleToggleSelection = React.useCallback((sessionId: string) => {
      chatSessionStore.toggleSessionSelection(sessionId);
    }, []);

    const handleBulkDelete = React.useCallback(() => {
      const count = chatSessionStore.selectedCount;

      Alert.alert(
        l10n.components.sidebarContent.bulkDeleteTitle,
        t(l10n.components.sidebarContent.bulkDeleteMessage, {
          count: count.toString(),
        }),
        [
          {
            text: l10n.common.cancel,
            style: 'cancel',
          },
          {
            text: l10n.common.delete,
            style: 'destructive',
            onPress: async () => {
              try {
                await chatSessionStore.bulkDeleteSessions();
              } catch {
                Alert.alert(
                  l10n.common.error,
                  l10n.components.sidebarContent.bulkDeleteError,
                );
              }
            },
          },
        ],
      );
    }, [l10n]);

    const handleBulkExport = React.useCallback(async () => {
      try {
        await chatSessionStore.bulkExportSessions();
      } catch {
        Alert.alert(
          l10n.common.error,
          l10n.components.sidebarContent.bulkExportError,
        );
      }
    }, [l10n]);

    // Key extractor for SectionList
    const keyExtractor = React.useCallback(
      (item: SessionMetaData) => item.id,
      [],
    );

    // Render section header (date labels)
    const renderSectionHeader = React.useCallback(
      ({section}: {section: {title: string}}) => (
        <View style={styles.drawerSection}>
          <Text variant="bodySmall" style={styles.dateLabel}>
            {section.title}
          </Text>
        </View>
      ),
      [styles.drawerSection, styles.dateLabel],
    );

    // Render session item
    // observer() HOC handles MobX reactivity for chatSessionStore.activeSessionId
    const renderItem = React.useCallback(
      ({item}: {item: SessionMetaData}) => {
        const isActive = chatSessionStore.activeSessionId === item.id;
        const isSelected = chatSessionStore.selectedSessionIds.has(item.id);
        return (
          <SessionItem
            session={item}
            isActive={isActive}
            isPinned={item.pinned || false}
            onPress={handleSessionPress}
            onLongPress={handleSessionLongPress}
            menuVisible={menuVisible === item.id}
            menuPosition={menuVisible === item.id ? menuPosition : EMPTY_MENU_POSITION}
            onMenuDismiss={closeMenu}
            onPressPin={handlePressPin}
            onPressRename={handlePressRename}
            onPressDelete={onPressDelete}
            onPressExport={handlePressExport}
            onPressSelect={handlePressSelect}
            isSelectionMode={chatSessionStore.isSelectionMode}
            isSelected={isSelected}
            onToggleSelection={handleToggleSelection}
            theme={theme}
            styles={styles}
            l10n={l10n}
          />
        );
      },
      [
        handleSessionPress,
        handleSessionLongPress,
        menuVisible,
        menuPosition,
        closeMenu,
        handlePressPin,
        handlePressRename,
        onPressDelete,
        handlePressExport,
        handlePressSelect,
        handleToggleSelection,
        theme,
        styles,
        l10n,
      ],
    );

    // List header with main menu items
    const handleNewChat = React.useCallback(async () => {
      chatSessionStore.exitSelectionMode();
      chatSessionStore.resetActiveSession();
      await palStore.ready;
      const defaultAssistant = palStore.pals.find(
        pal => pal.name === 'Ondrix' && pal.source === 'local',
      );
      await chatSessionStore.setActivePal(defaultAssistant?.id);
      navigateTo(ROUTES.CHAT);
    }, [navigateTo]);

    const ListHeaderComponent = React.useMemo(
      () => (
        <View style={styles.menuHeader}>
          <View style={styles.brandRow} testID="sidebar-brand-row">
            <Text variant="titleLarge" style={styles.brandTitle} testID="sidebar-brand-title">
              Ondrix
            </Text>
          </View>
          {isSearchOpen ? (
            <View style={styles.searchContainer}>
              <SearchIcon width={19} height={19} stroke={theme.colors.onSurface} />
              <TextInput
                autoFocus
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder={uiStore.language === 'ru' ? 'Поиск по чатам' : 'Search chats'}
                placeholderTextColor={theme.colors.onSurfaceVariant}
                style={styles.searchInput}
                returnKeyType="search"
                accessibilityLabel={uiStore.language === 'ru' ? 'Поиск по чатам' : 'Search chats'}
                testID="sidebar-search-input"
              />
              <TouchableOpacity
                onPress={() => setIsHistorySearchVisible(true)}
                activeOpacity={0.7}
                style={styles.searchCloseButton}
                accessibilityRole="button"
                accessibilityLabel={uiStore.language === 'ru' ? 'Поиск по сообщениям во всех чатах' : 'Search messages across all chats'}
                testID="sidebar-search-history">
                <Icon source="message-search" size={18} color={theme.colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setSearchQuery('');
                  setIsSearchOpen(false);
                }}
                activeOpacity={0.7}
                style={styles.searchCloseButton}
                accessibilityRole="button"
                accessibilityLabel={uiStore.language === 'ru' ? 'Закрыть поиск' : 'Close search'}
                testID="sidebar-search-close">
                <Icon source="close" size={18} color={theme.colors.onSurfaceVariant} />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.headerRow}>
              <TouchableOpacity
                onPress={() => setIsSearchOpen(true)}
                activeOpacity={0.72}
                style={styles.searchButton}
                accessibilityRole="button"
                accessibilityLabel={uiStore.language === 'ru' ? 'Поиск по чатам' : 'Search chats'}
                testID="sidebar-search-toggle">
                <SearchIcon width={20} height={20} stroke={theme.colors.onSurface} />
              </TouchableOpacity>
            </View>
          )}
          <View style={styles.featureNavigation} testID="qwen-feature-navigation">
            <TouchableOpacity style={styles.featureNavItem} onPress={() => navigateTo(ROUTES.CREATE)} accessibilityRole="button" testID="sidebar-qwen-create">
              <Icon source="creation" size={18} color={theme.colors.primary} />
              <Text style={styles.featureNavLabel}>{uiStore.language === 'ru' ? 'Создать' : 'Create'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.featureNavItem} onPress={() => navigateTo(ROUTES.PULSE)} accessibilityRole="button" testID="sidebar-qwen-pulse">
              <Icon source="lightning-bolt-outline" size={18} color={theme.colors.primary} />
              <Text style={styles.featureNavLabel}>{uiStore.language === 'ru' ? 'Лента' : 'Pulse'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.featureNavItem} onPress={() => navigateTo(ROUTES.COMMUNITY)} accessibilityRole="button" testID="sidebar-qwen-community">
              <Icon source="account-group-outline" size={18} color={theme.colors.primary} />
              <Text style={styles.featureNavLabel}>{uiStore.language === 'ru' ? 'Сообщество' : 'Community'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.featureNavItem} onPress={() => navigateTo(ROUTES.LIBRARY)} accessibilityRole="button" testID="sidebar-qwen-library">
              <Icon source="bookmark-multiple-outline" size={18} color={theme.colors.primary} />
              <Text style={styles.featureNavLabel}>{uiStore.language === 'ru' ? 'Библиотека' : 'My Library'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.featureNavItem} onPress={() => navigateTo(ROUTES.PROJECTS)} accessibilityRole="button" testID="sidebar-qwen-projects">
              <Icon source="folder-multiple-outline" size={18} color={theme.colors.primary} />
              <Text style={styles.featureNavLabel}>{uiStore.language === 'ru' ? 'Проекты' : 'Projects'}</Text>
            </TouchableOpacity>
          </View>
          <Text variant="labelSmall" style={styles.menuSectionTitle}>
            {l10n.components.sidebarContent.historyLabel}
          </Text>
        </View>
      ),
      [l10n, theme, styles, searchQuery, isSearchOpen, navigateTo],
    );

    return (
      <GestureHandlerRootView testID="sidebar-content" style={styles.sidebarContainer}>
        <View
          style={[
            styles.contentWrapper,
            {paddingTop: insets.top, paddingBottom: 0},
          ]}>
          {chatSessionStore.isSelectionMode ? (
            <>
              <SelectionModeHeader
                selectedCount={chatSessionStore.selectedCount}
                onCancel={handleExitSelectionMode}
                onExport={handleBulkExport}
                onDelete={handleBulkDelete}
                l10n={l10n}
                theme={theme}
                styles={styles}
              />
              <SelectAllRow
                allSelected={chatSessionStore.allSelected}
                onToggle={() =>
                  chatSessionStore.allSelected
                    ? chatSessionStore.deselectAllSessions()
                    : chatSessionStore.selectAllSessions()
                }
                l10n={l10n}
                styles={styles}
              />
              <Divider style={styles.selectAllDivider} />
              <SectionList
                sections={sections}
                keyExtractor={keyExtractor}
                renderItem={renderItem}
                renderSectionHeader={renderSectionHeader}
                stickySectionHeadersEnabled={false}
                contentContainerStyle={styles.scrollViewContent}
              />
            </>
          ) : (
            <View style={styles.historyListArea}>
              {ListHeaderComponent}
              <SectionList
                style={styles.historyList}
                sections={sections}
                keyExtractor={keyExtractor}
                renderItem={renderItem}
                renderSectionHeader={renderSectionHeader}
                stickySectionHeadersEnabled={false}
                contentContainerStyle={styles.scrollViewContent}
              />
            </View>
          )}
          {!chatSessionStore.isSelectionMode && (
            <View style={[styles.bottomBar, {paddingBottom: Math.max(insets.bottom, 12)}]}>
              <TouchableOpacity
                onPress={handleNewChat}
                activeOpacity={0.76}
                style={styles.newChatButton}
                accessibilityRole="button"
                accessibilityLabel={l10n.chat.contextNewChat}
                testID="sidebar-new-chat">
                <PlusIcon width={19} height={19} stroke={theme.colors.onPrimary} />
                <Text variant="titleSmall" style={styles.newChatLabel}>
                  {l10n.chat.contextNewChat}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => navigateTo(ROUTES.SETTINGS)}
                activeOpacity={0.76}
                style={styles.avatarButton}
                accessibilityRole="button"
                accessibilityLabel={l10n.components.sidebarContent.menuItems.settings}
                testID="drawer-item-settings">
                <View testID="sidebar-settings">
                  <SettingsIcon width={22} height={22} stroke={theme.colors.onSurfaceVariant} />
                </View>
              </TouchableOpacity>
            </View>
          )}
        </View>
        <RenameModal
          visible={sessionToRename !== null}
          onClose={() => setSessionToRename(null)}
          session={sessionToRename}
        />
        <HistorySearchSheet
          isVisible={isHistorySearchVisible}
          initialQuery={searchQuery}
          onClose={() => setIsHistorySearchVisible(false)}
          onSelect={handleHistorySearchSelect}
        />
      </GestureHandlerRootView>
    );
  },
);
