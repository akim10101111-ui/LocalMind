import React, {useEffect, useMemo, useRef, useState} from 'react';
import {AccessibilityInfo, Animated, Pressable, ScrollView, View} from 'react-native';
import {Icon, Text} from 'react-native-paper';
import {observer} from 'mobx-react';

import {OndrixLogo} from '../../assets/icons';
import {useTheme} from '../../hooks';
import {uiStore} from '../../store';
import {createStyles} from './styles';
import {motion} from '../../theme/tokens';

interface ChatEmptyPlaceholderProps {
  bottomComponentHeight: number;
  onPromptShortcut?: (prompt: string) => void;
}

type QuickAction = {
  id: string;
  label: string;
  icon: string;
  prompt: string;
};

const getQuickActions = (isRu: boolean): QuickAction[] => [
  {
    id: 'deep-research',
    label: isRu ? 'Исследование' : 'Deep Research',
    icon: 'school-outline',
    prompt: isRu ? 'Проведи глубокое исследование по теме: ' : 'Research this topic in depth and organize the findings: ',
  },
  {
    id: 'image-generation',
    label: isRu ? 'Изображение' : 'Image Generation',
    icon: 'image-outline',
    prompt: isRu ? 'Помоги создать изображение по описанию: ' : 'Help me create an image from this description: ',
  },
  {
    id: 'video-generation',
    label: isRu ? 'Видео' : 'Video Generation',
    icon: 'movie-outline',
    prompt: isRu ? 'Подготовь идею, сценарий и раскадровку видео на тему: ' : 'Develop a video concept, script, and storyboard for: ',
  },
  {
    id: 'artifacts',
    label: isRu ? 'Документ' : 'Artifacts',
    icon: 'file-document-outline',
    prompt: isRu ? 'Подготовь структурированный документ по теме: ' : 'Create a structured document about: ',
  },
  {
    id: 'website',
    label: isRu ? 'Сайт' : 'Website',
    icon: 'web',
    prompt: isRu ? 'Помоги спроектировать и создать сайт для: ' : 'Help design and build a website for: ',
  },
];

export const ChatEmptyPlaceholder = observer(
  ({bottomComponentHeight, onPromptShortcut}: ChatEmptyPlaceholderProps) => {
    const theme = useTheme();
    const isRu = uiStore.language === 'ru';
    const styles = useMemo(() => createStyles(theme), [theme]);
    const entrance = useRef(new Animated.Value(0)).current;
    const [reduceMotion, setReduceMotion] = useState(false);
    const quickActions = useMemo(() => getQuickActions(isRu), [isRu]);

    useEffect(() => {
      let mounted = true;
      AccessibilityInfo.isReduceMotionEnabled()
        .then(enabled => {
          if (mounted) setReduceMotion(enabled);
        })
        .catch(() => undefined);
      const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
      return () => {
        mounted = false;
        subscription.remove();
      };
    }, []);

    useEffect(() => {
      if (reduceMotion) {
        entrance.setValue(1);
        return;
      }
      const animation = Animated.timing(entrance, {
        toValue: 1,
        duration: motion.surface.enter,
        useNativeDriver: true,
      });
      animation.start();
      return () => animation.stop();
    }, [entrance, reduceMotion]);

    return (
      <Animated.View
        testID="sora-empty-state"
        style={[
          styles.container,
          {
            marginBottom: Math.min(bottomComponentHeight, 48),
            opacity: entrance,
            transform: [{translateY: entrance.interpolate({inputRange: [0, 1], outputRange: [8, 0]})}],
          },
        ]}>
        <View style={styles.brandLine}>
          <View style={styles.brandMark}>
            <OndrixLogo width={27} height={27} accessibilityLabel="Ondrix" accessibilityRole="image" />
          </View>
          <Text style={styles.brandText}>Ondrix</Text>
        </View>
        <Text accessibilityRole="header" style={styles.greeting}>
          {isRu ? 'Спроси Ondrix о чём угодно' : 'Ask Ondrix anything'}
        </Text>
        <Text style={styles.subtitle}>
          {isRu
            ? 'Идеи, исследования, документы и задачи — начни с одного сообщения.'
            : 'Ideas, research, documents, and everyday tasks — start with one message.'}
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickActions} keyboardShouldPersistTaps="handled">
          {quickActions.map(action => (
            <Pressable
              key={action.id}
              testID={`empty-prompt-${action.id}`}
              accessibilityRole="button"
              accessibilityLabel={action.label}
              onPress={() => onPromptShortcut?.(action.prompt)}
              style={({pressed}) => [styles.actionChip, pressed && styles.actionChipPressed]}>
              <Icon source={action.icon} size={16} color={theme.colors.primary} />
              <Text style={styles.actionChipText}>{action.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </Animated.View>
    );
  },
);
