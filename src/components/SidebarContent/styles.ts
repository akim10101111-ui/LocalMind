import {StyleSheet} from 'react-native';

import {MD3Theme} from 'react-native-paper';

export const createStyles = (theme: MD3Theme) =>
  StyleSheet.create({
    sidebarContainer: {
      flex: 1,
      backgroundColor: theme.dark
        ? theme.colors.background
        : theme.colors.surfaceVariant,
    },
    divider: {
      marginHorizontal: 16,
      backgroundColor: theme.colors.onSurfaceVariant,
      height: 1,
      opacity: 0.1,
    },
    contentWrapper: {
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
    },
    sessionDrawerItem: {
      width: '100%',
      minHeight: 54,
      marginHorizontal: 8,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 16,
      flexDirection: 'row',
      alignItems: 'center',
    },
    sessionDrawerItemActive: {
      backgroundColor: theme.colors.surfaceVariant,
    },
    sessionTitle: {
      flex: 1,
      flexShrink: 1,
      minWidth: 0,
      color: theme.colors.onSurface,
      fontFamily: 'Inter-Medium',
      fontSize: 14,
      lineHeight: 19,
      fontWeight: '500',
    },
    sessionPinIcon: {
      marginLeft: 8,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    menuDrawerItem: {
      height: 48,
      marginHorizontal: 12,
      borderRadius: 14,
    },
    versionText: {
      color: theme.colors.onSurfaceVariant,
      opacity: 0.7,
      fontSize: 12,
      fontWeight: '500',
    },
    drawerSection: {
      marginTop: 10,
    },
    dateLabel: {
      paddingLeft: 18,
      paddingVertical: 10,
      fontSize: 13,
      fontWeight: '600',
    },
    scrollViewContent: {
      flexGrow: 1,
      minHeight: 0,
    },
    mainContent: {
      flex: 1,
    },
    // Keep brand/search fixed while only the chat history scrolls.
    historyListArea: {
      flex: 1,
      minHeight: 0,
      flexDirection: 'column',
    },
    historyList: {
      flex: 1,
      minHeight: 0,
    },
    // The Paper menu is portal-rendered; do not reserve a fixed 170dp column
    // beside every chat row. That width was squeezing the actual chat title.
    menu: {},
    menuHeader: {
      paddingTop: 10,
      paddingBottom: 5,
    },
    headerRow: {
      minHeight: 52,
      paddingHorizontal: 20,
      marginBottom: 10,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    brandTitle: {
      color: theme.colors.onSurface,
      fontFamily: 'Inter-SemiBold',
      fontSize: 27,
      lineHeight: 34,
      fontWeight: '600',
      letterSpacing: -0.7,
    },
    searchButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surfaceVariant,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.outlineVariant,
    },
    searchContainer: {
      minHeight: 44,
      marginHorizontal: 18,
      marginBottom: 10,
      paddingHorizontal: 12,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
      borderRadius: 22,
      backgroundColor: theme.colors.surfaceVariant,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.outlineVariant,
    },
    searchInput: {
      flex: 1,
      color: theme.colors.onSurface,
      fontSize: 14,
      paddingVertical: 5,
      minWidth: 0,
    },
    searchCloseButton: {
      width: 36,
      height: 36,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
    },
    settingsRow: {
      minHeight: 48,
      paddingHorizontal: 20,
      marginBottom: 10,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
    },
    settingsLabel: {
      color: theme.colors.onSurface,
      fontSize: 15,
      fontWeight: '500',
    },
    bottomBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 18,
      paddingTop: 8,
      backgroundColor: 'transparent',
      borderTopWidth: 0,
    },
    avatarButton: {
      width: 46,
      height: 46,
      borderRadius: 23,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'transparent',
      borderWidth: 0,
      elevation: 0,
    },
    avatarText: {
      color: theme.colors.onSurface,
      fontSize: 22,
      fontWeight: '600',
    },
    newChatButton: {
      width: 168,
      minHeight: 48,
      paddingHorizontal: 15,
      borderRadius: 17,
      backgroundColor: 'transparent',
      borderWidth: 1.25,
      borderColor: theme.colors.primary,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 9,
      elevation: 0,
    },
    newChatLabel: {
      color: theme.colors.primary,
      fontSize: 15,
      fontWeight: '700',
      letterSpacing: -0.1,
    },
    menuSectionTitle: {
      color: theme.colors.onSurfaceVariant,
      paddingHorizontal: 20,
      paddingTop: 10,
      paddingBottom: 4,
      fontSize: 13,
      fontWeight: '600',
      letterSpacing: 0.25,
    },
    sessionItem: {
      position: 'relative',
    },
    sessionTouchable: {
      flex: 1,
      flexShrink: 1,
      minWidth: 0,
    },
    // Selection mode styles
    selectionModeHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.outline,
      backgroundColor: theme.colors.surface,
    },
    selectedCountText: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.onSurface,
      flex: 1,
      textAlign: 'center',
    },
    sessionItemContainer: {
      width: '100%',
      alignSelf: 'stretch',
      flexDirection: 'row',
      alignItems: 'center',
      position: 'relative',
    },
    sessionCheckbox: {
      marginLeft: 8,
      marginRight: 4,
      flexShrink: 0,
    },
    menuDivider: {
      marginVertical: 4,
    },
    // Header action buttons (export, delete icons)
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
    },
    headerActionButton: {
      padding: 4,
    },
    headerActionButtonDisabled: {
      opacity: 0.4,
    },
    // Select all row
    selectAllRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      paddingHorizontal: 16,
      backgroundColor: theme.colors.surface,
    },
    selectAllCheckbox: {
      marginRight: 12,
    },
    selectAllText: {
      fontSize: 16,
      color: theme.colors.onSurface,
    },
    selectAllDivider: {
      backgroundColor: theme.colors.outline,
      opacity: 0.3,
    },
  });
