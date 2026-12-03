import React from 'react';
import {View} from 'react-native';
import {observer} from 'mobx-react';
import {Text} from 'react-native-paper';

import {SoRaLogo} from '../../assets/icons';
import {useTheme} from '../../hooks';
import {uiStore} from '../../store';
import {createStyles} from './styles';

interface ChatEmptyPlaceholderProps {
  bottomComponentHeight: number;
}

const getGreeting = (hour: number, isRu: boolean): string => {
  if (hour < 5) {
    return isRu ? 'Доброй ночи' : 'Good night';
  }
  if (hour < 12) {
    return isRu ? 'Доброе утро' : 'Good morning';
  }
  if (hour < 18) {
    return isRu ? 'Добрый день' : 'Good afternoon';
  }
  return isRu ? 'Добрый вечер' : 'Good evening';
};

/**
 * Branded first-chat state. The greeting follows the device's local time and
 * the helper line gives the user a clear first action without adding clutter.
 */
export const ChatEmptyPlaceholder = observer(
  ({bottomComponentHeight}: ChatEmptyPlaceholderProps) => {
    const theme = useTheme();
    const isRu = uiStore.language === 'ru';
    const styles = createStyles(theme);
    const greeting = getGreeting(new Date().getHours(), isRu);
    return (
      <View
        testID="sora-empty-state"
        style={[
          styles.container,
          {marginBottom: Math.min(bottomComponentHeight, 48)},
        ]}>
        <SoRaLogo
          width={76}
          height={76}
          accessibilityLabel="SoRa"
          accessibilityRole="image"
        />
        <Text accessibilityRole="header" style={styles.greeting}>
          {greeting}
        </Text>
        <Text style={styles.subtitle}>
          {isRu
            ? 'Я рядом, чтобы помочь с идеями, задачами и вопросами.'
            : 'Ask, explore, or create — I am ready when you are.'}
        </Text>
      </View>
    );
  },
);
