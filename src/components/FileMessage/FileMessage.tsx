import * as React from 'react';
import {Image, Text, View} from 'react-native';

import {useTheme} from '../../hooks';

import {styles} from './styles';

import {MessageType} from '../../utils/types';
import {formatBytes, L10nContext} from '../../utils';

export interface FileMessageProps {
  message: MessageType.DerivedFile;
}

export const FileMessage = ({message}: FileMessageProps) => {
  const l10n = React.useContext(L10nContext);
  const theme = useTheme();
  const {container, icon, iconContainer, name, size, textContainer} = styles({
    theme,
  });

  return (
    <View
      accessibilityLabel={
        l10n.components.fileMessage.fileButtonAccessibilityLabel
      }
      style={container}>
      <View style={iconContainer}>
        {theme.icons?.documentIcon?.() ?? (
          <Image
            source={require('../../assets/icon-document.png')}
            style={icon}
          />
        )}
      </View>
      <View style={textContainer}>
        <Text style={name} numberOfLines={2}>
          {message.name}
        </Text>
        <Text style={size}>{formatBytes(message.size)}</Text>
      </View>
    </View>
  );
};
