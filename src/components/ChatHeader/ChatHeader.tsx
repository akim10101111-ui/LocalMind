import React from 'react';
import {Platform, View} from 'react-native';
import {observer} from 'mobx-react';
import {Icon, Text} from 'react-native-paper';

import {createStyles} from './styles';
import {HeaderRight} from '../HeaderRight';
import {
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import {getDefaultHeaderHeight} from '@react-navigation/elements';
import {useTheme} from '../../hooks';
import {chatSessionStore} from '../../store';
import {HeaderLeft} from '../HeaderLeft';

export const ChatHeader: React.FC = observer(() => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const layout = useSafeAreaFrame();

  const hasDynamicIsland = Platform.OS === 'ios' && insets.top > 50;
  const statusBarHeight = hasDynamicIsland ? insets.top - 5 : insets.top;
  const headerHeight = getDefaultHeaderHeight(layout, false, statusBarHeight);
  const styles = createStyles({theme, insets, headerHeight});

  const headerStyle = chatSessionStore?.shouldShowHeaderDivider
    ? styles.headerWithDivider
    : styles.headerWithoutDivider;

  return (
    <View testID="header-view" style={[styles.container, headerStyle]}>
      <View style={styles.leftSection}>
        <HeaderLeft />
        <View style={styles.assistantSelector} testID="qwen-assistant-selector">
          <Text style={styles.assistantSelectorText}>Ondrix</Text>
          <Icon source="chevron-down" size={16} color={theme.colors.onSurfaceVariant} />
        </View>
      </View>
      <HeaderRight />
    </View>
  );
});
