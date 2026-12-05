import {StyleSheet} from 'react-native';

import {MessageType, Theme, User} from '../../utils/types';

export const styles = ({
  message,
  theme,
  user,
}: {
  message: MessageType.DerivedFile;
  theme: Theme;
  user?: User;
}) =>
  StyleSheet.create({
    container: {
      alignItems: 'center',
      flexDirection: 'row',
      padding: theme.insets.messageInsetsVertical,
      paddingRight: theme.insets.messageInsetsHorizontal,
    },
    icon: {
      tintColor:
        user?.id === message.author.id
          ? theme.colors.sentMessageDocumentIcon
          : theme.colors.receivedMessageDocumentIcon,
    },
    iconContainer: {
      alignItems: 'center',
      backgroundColor:
        user?.id === message.author.id
          ? `${String(theme.colors.sentMessageDocumentIcon)}33`
          : `${String(theme.colors.receivedMessageDocumentIcon)}33`,
      borderRadius: theme.radius.l,
      height: 42,
      justifyContent: 'center',
      width: 42,
    },
    name: {
      ...theme.typography.bodyM,
      color: theme.colors.onSurface,
      fontWeight: '500',
      flexShrink: 1,
    },
    size: {
      ...theme.typography.captionM,
      color: theme.colors.onSurfaceVariant,
      marginTop: theme.spacing.xxs,
    },
    textContainer: {
      flex: 1,
      flexShrink: 1,
      minWidth: 0,
      marginLeft: theme.spacing.m,
    },
  });
