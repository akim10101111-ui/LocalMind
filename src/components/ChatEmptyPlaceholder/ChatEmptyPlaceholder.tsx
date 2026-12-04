import React, {useEffect, useRef} from 'react';
import {Animated} from 'react-native';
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

export const ChatEmptyPlaceholder = observer(
  ({bottomComponentHeight}: ChatEmptyPlaceholderProps) => {
    const theme = useTheme();
    const isRu = uiStore.language === 'ru';
    const styles = createStyles(theme);
    const entrance = useRef(new Animated.Value(0)).current;
    const logoPulse = useRef(new Animated.Value(1)).current;
    const greeting = getGreeting(new Date().getHours(), isRu);

    useEffect(() => {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(logoPulse, {
            toValue: 1.035,
            duration: 1450,
            useNativeDriver: true,
          }),
          Animated.timing(logoPulse, {
            toValue: 1,
            duration: 1450,
            useNativeDriver: true,
          }),
        ]),
      );
      pulse.start();
      return () => pulse.stop();
    }, [logoPulse]);

    useEffect(() => {
      Animated.timing(entrance, {
        toValue: 1,
        duration: 360,
        useNativeDriver: true,
      }).start();
    }, [entrance]);

    return (
      <Animated.View
        testID="sora-empty-state"
        style={[
          styles.container,
          {
            marginBottom: Math.min(bottomComponentHeight, 48),
            opacity: entrance,
            transform: [
              {
                translateY: entrance.interpolate({
                  inputRange: [0, 1],
                  outputRange: [8, 0],
                }),
              },
            ],
          },
        ]}>
        <Animated.View style={{transform: [{scale: logoPulse}]}}>
          <SoRaLogo
            width={76}
            height={76}
            accessibilityLabel="SoRa"
            accessibilityRole="image"
          />
        </Animated.View>
        <Text accessibilityRole="header" style={styles.greeting}>
          {greeting}
        </Text>
        <Text style={styles.subtitle}>
          {isRu
            ? 'Начните с вопроса, идеи или файла — я помогу разобраться и довести дело до результата.'
            : 'Start with a question, an idea, or a file. I will help you work it through.'}
        </Text>
      </Animated.View>
    );
  },
);
