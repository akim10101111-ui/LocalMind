import {StyleSheet} from 'react-native';

import {getUserAvatarNameColor} from '../../utils';
import {MessageType, Theme, User} from '../../utils/types';

export const styles = ({
  message,
  theme,
  user,
}: {
  message: MessageType.Text | MessageType.AssistantTurn;
  theme: Theme;
  user?: User;
}) =>
  StyleSheet.create({
    descriptionText: {
      ...theme.typography.bodyS,
      color: theme.colors.onSurfaceVariant,
      marginTop: theme.spacing.xs,
    },
    headerText: {
      ...theme.typography.uiS,
      fontWeight: '700',
      color: getUserAvatarNameColor(
        message.author,
        theme.colors.userAvatarNameColors,
      ),
      marginBottom: 6,
    },
    titleText: {
      ...theme.typography.titleS,
      color: theme.colors.onSurface,
      fontWeight: '700',
    },
    text: {
      ...theme.typography.bodyM,
      color: theme.colors.onSurface,
      fontWeight: '500',
    },
    textContainer: {
      marginHorizontal:
        user?.id === message.author.id
          ? theme.insets.messageInsetsHorizontal
          : 0,
      marginVertical: theme.insets.messageInsetsVertical,
    },
    imageContainer: {
      marginBottom: 8,
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    imageThumbnail: {
      width: 80,
      height: 80,
      borderRadius: theme.radius.s,
      overflow: 'hidden',
      backgroundColor: theme.colors.surfaceVariant,
    },
    imageContent: {
      width: '100%',
      height: '100%',
    },
    imagePreviewModal: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.9)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    imagePreviewCloseButton: {
      position: 'absolute',
      top: 50,
      right: 20,
      zIndex: 1,
    },
    imagePreviewContent: {
      width: '100%',
      height: '80%',
    },
  });
