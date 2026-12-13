import React from 'react';
import {Text} from 'react-native';
import {runInAction} from 'mobx';

import {NavigationContainer} from '@react-navigation/native';
import {
  createDrawerNavigator,
  DrawerContentComponentProps,
  useDrawerStatus,
} from '@react-navigation/drawer';
import {render, fireEvent, waitFor} from '@testing-library/react-native';

import {SidebarContent} from '../SidebarContent';

import {chatSessionStore} from '../../../store';

const ChatScreen = () => <Text>Chat Screen</Text>;
const ModelsScreen = () => <Text>Models Screen</Text>;
const SettingsScreen = () => <Text>Settings Screen</Text>;
const PluginsScreen = ({navigation}: any) => (
  <>
    <Text>Plugins Screen</Text>
    <Text onPress={() => navigation.openDrawer()}>open-drawer</Text>
  </>
);
const CodeScreen = ({navigation}: any) => (
  <>
    <Text>Code Screen</Text>
    <Text onPress={() => navigation.openDrawer()}>open-drawer</Text>
  </>
);

const Drawer = createDrawerNavigator();

const renderSidebarContent = (props: DrawerContentComponentProps) => (
  <SidebarContent {...props} />
);

const TestNavigator = () => (
  <NavigationContainer>
    <Drawer.Navigator drawerContent={renderSidebarContent}>
      <Drawer.Screen name="Chat" component={ChatScreen} />
      <Drawer.Screen name="Models" component={ModelsScreen} />
      <Drawer.Screen name="Settings" component={SettingsScreen} />
      <Drawer.Screen name="Plugins" component={PluginsScreen} />
      <Drawer.Screen name="Code" component={CodeScreen} />
    </Drawer.Navigator>
  </NavigationContainer>
);

const StatusChatScreen = ({navigation}: any) => {
  const status = useDrawerStatus();
  return (
    <>
      <Text>{`drawer:${status}`}</Text>
      <Text onPress={() => navigation.openDrawer()}>open-drawer</Text>
    </>
  );
};

const DrawerStatusNavigator = () => (
  <NavigationContainer>
    <Drawer.Navigator drawerContent={renderSidebarContent}>
      <Drawer.Screen name="Chat" component={StatusChatScreen} />
      <Drawer.Screen name="Models" component={ModelsScreen} />
    </Drawer.Navigator>
  </NavigationContainer>
);

describe('SidebarContent Component', () => {
  it('shows Ondrix navigation without retired Pals and Plus sections', () => {
    const {getByText, getByTestId, queryByText, queryByTestId} = render(<TestNavigator />);

    expect(getByText('Ondrix')).toBeTruthy();
    expect(getByTestId('sidebar-new-chat')).toBeTruthy();
    expect(getByTestId('sidebar-search-toggle')).toBeTruthy();
    expect(queryByTestId('sidebar-search-input')).toBeNull();
    expect(getByTestId('sidebar-settings')).toBeTruthy();
    expect(getByTestId('sidebar-plugins')).toBeTruthy();
    expect(getByTestId('sidebar-code')).toBeTruthy();
    expect(queryByTestId('drawer-item-chat')).toBeNull();
    expect(queryByText('Pals')).toBeNull();
    expect(queryByText('PocketPal Plus')).toBeNull();
  });

  it('calls loadSessionList on mount', () => {
    render(<TestNavigator />);

    // loadSessionList is called when the component mounts
    expect(chatSessionStore.loadSessionList).toHaveBeenCalledTimes(1);
  });

  it('renders session groups and readable chat title rows', () => {
    const {getByText, getByTestId} = render(<TestNavigator />);

    expect(getByText('Today')).toBeTruthy();
    expect(getByText('Yesterday')).toBeTruthy();

    expect(getByText('Session 1')).toBeTruthy();
    expect(getByText('Session 2')).toBeTruthy();
    expect(getByTestId('sidebar-session-title-session-1').props.numberOfLines).toBe(2);
    expect(getByTestId('sidebar-session-title-session-2').props.numberOfLines).toBe(2);
  });

  it('opens the plugins and code sections from the top of the sidebar', async () => {
    const {getByTestId, getByText} = render(<TestNavigator />);

    fireEvent.press(getByTestId('sidebar-plugins'));
    await waitFor(() => expect(getByText('Plugins Screen')).toBeTruthy());

    fireEvent.press(getByText('open-drawer'));
    fireEvent.press(getByTestId('sidebar-code'));
    await waitFor(() => expect(getByText('Code Screen')).toBeTruthy());
  });

  it('starts a fresh chat from the sidebar action', async () => {
    const {getByTestId, getByText} = render(<TestNavigator />);

    fireEvent.press(getByTestId('sidebar-new-chat'));

    await waitFor(() => {
      expect(getByText('Chat Screen')).toBeTruthy();
    });
    expect(chatSessionStore.exitSelectionMode).toHaveBeenCalled();
    expect(chatSessionStore.resetActiveSession).toHaveBeenCalled();
  });

  it('filters recent chats from the sidebar search field', () => {
    const {getByTestId, getByText, queryByText} = render(<TestNavigator />);

    fireEvent.press(getByTestId('sidebar-search-toggle'));
    fireEvent.changeText(getByTestId('sidebar-search-input'), 'Session 1');

    expect(getByText('Session 1')).toBeTruthy();
    expect(queryByText('Session 2')).toBeNull();
  });

  it('closes the compact search field and clears its query', () => {
    const {getByTestId, queryByTestId} = render(<TestNavigator />);

    fireEvent.press(getByTestId('sidebar-search-toggle'));
    expect(getByTestId('sidebar-search-input')).toBeTruthy();
    fireEvent.press(getByTestId('sidebar-search-close'));

    expect(queryByTestId('sidebar-search-input')).toBeNull();
    expect(getByTestId('sidebar-search-toggle')).toBeTruthy();
  });

  describe('closes the drawer when the target is already focused', () => {
    const renderOpenDrawerOnChat = async () => {
      const utils = render(<DrawerStatusNavigator />);
      fireEvent.press(utils.getByText('open-drawer'));
      await waitFor(() => expect(utils.getByText('drawer:open')).toBeTruthy());
      return utils;
    };

    it('after pressing a session', async () => {
      const {getByText} = await renderOpenDrawerOnChat();

      fireEvent.press(getByText('Session 1'));

      await waitFor(() => expect(getByText('drawer:closed')).toBeTruthy());
    });

    it('after pressing New Chat', async () => {
      const {getByText, getByTestId} = await renderOpenDrawerOnChat();

      fireEvent.press(getByTestId('sidebar-new-chat'));

      await waitFor(() => expect(getByText('drawer:closed')).toBeTruthy());
    });
  });

  it('opens Settings from the compact sidebar navigation', () => {
    const {getByTestId, getByText, queryByText} = render(<TestNavigator />);

    fireEvent.press(getByTestId('sidebar-settings'));
    expect(getByText('Settings Screen')).toBeTruthy();
    expect(queryByText('Chat Screen')).toBeNull();
  });

  describe('Selection Mode', () => {
    beforeEach(() => {
      jest.clearAllMocks();
      // Reset selection mode state
      runInAction(() => {
        chatSessionStore.isSelectionMode = false;
        chatSessionStore.selectedSessionIds.clear();
      });
    });

    it('selection mode shows header with Cancel, count, and action icons', () => {
      runInAction(() => {
        chatSessionStore.isSelectionMode = true;
        chatSessionStore.selectedSessionIds.add('session-1');
      });

      const {getByTestId, getByText} = render(<TestNavigator />);

      // Check for Cancel button
      expect(getByTestId('cancel-selection-button')).toBeTruthy();

      // Check for count text
      expect(getByText('1 selected')).toBeTruthy();

      // Check for direct action icons (export and delete)
      expect(getByTestId('bulk-export-button')).toBeTruthy();
      expect(getByTestId('bulk-delete-button')).toBeTruthy();

      // Check for Select all row
      expect(getByTestId('select-all-row')).toBeTruthy();
    });

    it('checkboxes appear next to sessions in selection mode', () => {
      runInAction(() => {
        chatSessionStore.isSelectionMode = true;
      });

      const {getByTestId} = render(<TestNavigator />);

      // Checkboxes should be present for each session
      expect(getByTestId('checkbox-session-1')).toBeTruthy();
      expect(getByTestId('checkbox-session-2')).toBeTruthy();
    });

    it('tapping session toggles selection in selection mode', () => {
      runInAction(() => {
        chatSessionStore.isSelectionMode = true;
      });

      const {getByText} = render(<TestNavigator />);

      // Tap a session
      const session1 = getByText('Session 1');
      fireEvent.press(session1);

      // Verify toggleSessionSelection was called
      expect(chatSessionStore.toggleSessionSelection).toHaveBeenCalledWith(
        'session-1',
      );
    });

    it('tapping checkbox toggles selection', () => {
      runInAction(() => {
        chatSessionStore.isSelectionMode = true;
      });

      const {getByTestId} = render(<TestNavigator />);

      // Tap checkbox
      const checkbox = getByTestId('checkbox-session-1');
      fireEvent.press(checkbox);

      // Verify toggleSessionSelection was called
      expect(chatSessionStore.toggleSessionSelection).toHaveBeenCalledWith(
        'session-1',
      );
    });

    it('header shows correct N selected count', () => {
      runInAction(() => {
        chatSessionStore.isSelectionMode = true;
        chatSessionStore.selectedSessionIds.add('session-1');
        chatSessionStore.selectedSessionIds.add('session-2');
      });

      const {getByText} = render(<TestNavigator />);

      expect(getByText('2 selected')).toBeTruthy();
    });

    it('Cancel button exits selection mode', () => {
      runInAction(() => {
        chatSessionStore.isSelectionMode = true;
        chatSessionStore.selectedSessionIds.add('session-1');
      });

      const {getByTestId} = render(<TestNavigator />);

      // Click Cancel button
      const cancelButton = getByTestId('cancel-selection-button');
      fireEvent.press(cancelButton);

      // Verify exitSelectionMode was called
      expect(chatSessionStore.exitSelectionMode).toHaveBeenCalled();
    });

    it('long-press is disabled in selection mode', () => {
      runInAction(() => {
        chatSessionStore.isSelectionMode = true;
      });

      const {getByText} = render(<TestNavigator />);

      // Try to long-press on a session with proper event object
      const session1 = getByText('Session 1');
      fireEvent(session1, 'longPress', {
        nativeEvent: {pageX: 0, pageY: 0},
      });

      // Menu should not appear - no new menu items should be rendered
      // This is verified by checking that the session is still pressable for selection
      fireEvent.press(session1);
      expect(chatSessionStore.toggleSessionSelection).toHaveBeenCalled();
    });

    it('does not show checkboxes when not in selection mode', () => {
      runInAction(() => {
        chatSessionStore.isSelectionMode = false;
      });

      const {queryByTestId} = render(<TestNavigator />);

      // Checkboxes should not be present
      expect(queryByTestId('checkbox-session-1')).toBeNull();
      expect(queryByTestId('checkbox-session-2')).toBeNull();
    });

    it('tapping session in normal mode navigates to chat', async () => {
      runInAction(() => {
        chatSessionStore.isSelectionMode = false;
      });

      const {getByText} = render(<TestNavigator />);

      // Tap session
      const session1 = getByText('Session 1');
      fireEvent.press(session1);

      // Should call setActiveSession, not toggleSessionSelection
      await waitFor(() => {
        expect(chatSessionStore.setActiveSession).toHaveBeenCalledWith(
          'session-1',
        );
      });
      expect(chatSessionStore.toggleSessionSelection).not.toHaveBeenCalled();
    });
  });
});
