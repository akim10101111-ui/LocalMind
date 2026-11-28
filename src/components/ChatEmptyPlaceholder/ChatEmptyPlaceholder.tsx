import React from 'react';
import {View} from 'react-native';
import {observer} from 'mobx-react';

import {SoRaLogo} from '../../assets/icons';
import {createStyles} from './styles';

interface ChatEmptyPlaceholderProps {
  bottomComponentHeight: number;
}

/**
 * The empty conversation state is the SoRa brand mark only.
 * FlatList removes this component as soon as the first message is added.
 */
export const ChatEmptyPlaceholder = observer(
  ({bottomComponentHeight}: ChatEmptyPlaceholderProps) => {
    const styles = createStyles();
    return (
      <View
        testID="sora-empty-state"
        style={[styles.container, {marginBottom: Math.min(bottomComponentHeight, 48)}]}>
        <SoRaLogo
          width={104}
          height={104}
          accessibilityLabel="SoRa"
          accessibilityRole="image"
        />
      </View>
    );
  },
);
