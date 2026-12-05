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
      height: 50,
      marginHorizontal: 10,
      borderRadius: 16,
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
      paddingLeft: 16,
      paddingVertical: 10,
    },
    scrollViewContent: {
      flexGrow: 1,
      minHeight: 0,
    },
    mainContent: {
      flex: 1,
    },
    menu: {
      width: 170,
    },
    menuHeader: {
      paddingTop: 16,
      paddingBottom: 8,
    },
    brandRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 18,
      paddingTop: 6,
      paddingBottom: 18,
      gap: 12,
    },
    brandMark: {
      width: 44,
      height: 44,
      borderRadius: 15,
      backgroundColor: theme.dark ? '#171715' : '#F0EEE5',
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    brandCopy: {
      flex: 1,
      minWidth: 0,
    },
    brandTitle: {
      color: theme.colors.onSurface,
      fontFamily: 'Inter-SemiBold',
      fontSize: 22,
      lineHeight: 28,
      fontWeight: '400',
      letterSpacing: -0.5,
    },
    brandSubtitle: {
      color: theme.colors.onSurfaceVariant,
      marginTop: 2,
    },
    searchContainer: {
      minHeight: 50,
      marginHorizontal: 16,
      marginBottom: 16,
      paddingHorizontal: 15,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      borderRadius: 18,
      backgroundColor: theme.colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.outlineVariant,
    },
    searchInput: {
      flex: 1,
      color: theme.colors.onSurface,
      fontSize: 14,
      paddingVertical: 7,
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
      paddingHorizontal: 16,
      paddingTop: 12,
      backgroundColor: theme.dark
        ? theme.colors.background
        : theme.colors.surfaceVariant,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.outlineVariant,
    },
    avatarButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surfaceVariant,
      borderWidth: 0,
      borderColor: theme.colors.outlineVariant,
      elevation: 0,
    },
    avatarText: {
      color: theme.colors.onSurface,
      fontSize: 22,
      fontWeight: '600',
    },
    newChatButton: {
      flex: 1,
      minHeight: 50,
      marginLeft: 10,
      paddingHorizontal: 18,
      borderRadius: 18,
      backgroundColor: theme.colors.primaryContainer,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.outlineVariant,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 9,
      elevation: 0,
    },
    newChatLabel: {
      color: theme.colors.onPrimaryContainer,
      fontWeight: '600',
    },
    menuSectionTitle: {
      color: theme.colors.onSurfaceVariant,
      paddingHorizontal: 20,
      paddingTop: 10,
      paddingBottom: 4,
      fontSize: 12,
      fontWeight: '600',
      letterSpacing: 0.4,
    },
    sessionItem: {
      position: 'relative',
    },
    sessionTouchable: {
      flex: 1,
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
      flexDirection: 'row',
      alignItems: 'center',
      position: 'relative',
    },
    sessionCheckbox: {
      marginLeft: 8,
      marginRight: 4,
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
