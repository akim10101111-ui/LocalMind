import React, {useMemo, useState} from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import {Icon, Text} from 'react-native-paper';
import {SafeAreaView} from 'react-native-safe-area-context';

import {useTheme} from '../../hooks';
import {chatSessionStore, uiStore} from '../../store';
import {ROUTES} from '../../utils/navigationConstants';
import {OndrixLogo} from '../../assets/icons';

type ToolScreenProps = any;

const TOOL_BANNERS: Record<string, any> = {
  research: require('../../assets/qwen/banner_deep_research.webp'),
  pdf: require('../../assets/qwen/banner_ic_pdf_banner.webp'),
  podcast: require('../../assets/qwen/banner_ic_podcast_banner.webp'),
  slides: require('../../assets/qwen/banner_ic_slides_cover.webp'),
  website: require('../../assets/qwen/banner_ic_web_dev_banner.webp'),
  project: require('../../assets/qwen/banner_bg_project_guide.webp'),
  image: require('../../assets/qwen/ic_bar_image.webp'),
  'image-edit': require('../../assets/qwen/ic_bar_image_edit.webp'),
  video: require('../../assets/qwen/ic_bar_video.webp'),
  travel: require('../../assets/qwen/ic_bar_travel.webp'),
  code: require('../../assets/qwen/ic_bar_web_dev.webp'),
  artifacts: require('../../assets/qwen/ic_bar_artifacts.webp'),
};

const TOOL_SUGGESTIONS: Record<string, string[]> = {
  research: ['Сравни разные подходы', 'Добавь источники и выводы', 'Сделай краткое резюме'],
  image: ['Минималистичный стиль', 'Кинематографичный свет', 'Реалистичная детализация'],
  'image-edit': ['Измени фон', 'Улучши освещение', 'Сохрани композицию'],
  video: ['Короткий ролик на 15 секунд', 'Добавь раскадровку', 'Опиши движение камеры'],
  artifacts: ['Оформи как отчёт', 'Добавь таблицы', 'Сделай краткое резюме'],
  slides: ['10 слайдов', 'Минималистичный стиль', 'Добавь заметки докладчика'],
  website: ['Адаптивный мобильный дизайн', 'Современный минимализм', 'Добавь тёмную тему'],
  travel: ['Учитывай небольшой бюджет', 'Добавь маршрут на карте', 'Подбери места без толп'],
  pdf: ['Сделай конспект', 'Извлеки таблицы', 'Найди спорные моменты'],
  podcast: ['Диалог двух ведущих', 'Выпуск на 10 минут', 'Добавь вопросы гостю'],
  code: ['Добавь тесты', 'Продумай обработку ошибок', 'Объясни архитектуру'],
  project: ['Разбей на этапы', 'Составь план запуска', 'Добавь критерии готовности'],
};

const FILE_TOOLS = new Set(['pdf', 'artifacts', 'slides', 'project']);
const MEDIA_TOOLS = new Set(['image', 'image-edit', 'video', 'podcast']);

export const QwenToolScreen: React.FC<ToolScreenProps> = ({navigation, route}) => {
  const theme = useTheme();
  const isRu = uiStore.language === 'ru';
  const styles = useMemo(() => createStyles(theme), [theme]);
  const params = route?.params ?? {};
  const toolId = typeof params.toolId === 'string' ? params.toolId : 'research';
  const title = typeof params.title === 'string' ? params.title : (isRu ? 'Инструмент' : 'Tool');
  const description = typeof params.description === 'string' ? params.description : '';
  const promptPrefix = typeof params.prompt === 'string' ? params.prompt : '';
  const icon = typeof params.icon === 'string' ? params.icon : 'creation-outline';
  const [task, setTask] = useState('');
  const [showAllSuggestions, setShowAllSuggestions] = useState(false);
  const banner = TOOL_BANNERS[toolId];
  const suggestions = TOOL_SUGGESTIONS[toolId] ?? [];
  const visibleSuggestions = showAllSuggestions ? suggestions : suggestions.slice(0, 3);

  const startInChat = () => {
    const details = task.trim();
    const prompt = details
      ? `${promptPrefix.trim()}\n\n${isRu ? 'Дополнительные требования:' : 'Additional requirements:'} ${details}`
      : promptPrefix.trim();
    if (!prompt) return;
    chatSessionStore.resetActiveSession();
    navigation.navigate(ROUTES.CHAT, {
      qwenPrompt: prompt,
      qwenRequestId: Date.now(),
      qwenToolId: toolId,
    });
  };

  const addSuggestion = (suggestion: string) => {
    setTask(current => {
      const currentTrimmed = current.trim();
      if (!currentTrimmed) return suggestion;
      return currentTrimmed.includes(suggestion)
        ? current
        : `${currentTrimmed}\n${suggestion}`;
    });
  };

  const handleBack = () => {
    if (navigation?.canGoBack?.()) {
      navigation.goBack();
    } else {
      navigation.navigate(ROUTES.CREATE);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable
          onPress={handleBack}
          style={styles.backButton}
          accessibilityRole="button"
          accessibilityLabel={isRu ? 'Назад' : 'Back'}>
          <Icon source="chevron-left" size={25} color={theme.colors.onSurface} />
        </Pressable>
        <OndrixLogo width={34} height={34} accessibilityLabel="Ondrix" accessibilityRole="image" />
        <View style={styles.topBarCopy}>
          <Text style={styles.brandName}>Ondrix</Text>
          <Text style={styles.topBarCaption}>{isRu ? 'Инструменты' : 'Tools'}</Text>
        </View>
        <View style={styles.topBarIcon}>
          <Icon source={icon} size={19} color={theme.colors.primary} />
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            {banner ? (
              <Image source={banner} resizeMode="contain" style={styles.heroImage} />
            ) : (
              <View style={styles.heroFallback}>
                <Icon source={icon} size={40} color={theme.colors.primary} />
              </View>
            )}
            <View style={styles.heroText}>
              <Text style={styles.eyebrow}>{isRu ? 'ИНСТРУМЕНТ ONDRIX' : 'ONDRIX TOOL'}</Text>
              <Text accessibilityRole="header" style={styles.title}>{title}</Text>
              <Text style={styles.description}>{description}</Text>
            </View>
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{isRu ? 'Опиши задачу' : 'Describe your task'}</Text>
            <Text style={styles.optional}>{isRu ? 'Необязательно' : 'Optional'}</Text>
          </View>
          <TextInput
            value={task}
            onChangeText={setTask}
            placeholder={isRu ? 'Расскажи, что нужно получить, укажи стиль, детали и ограничения…' : 'Describe the result you need, style, details and constraints…'}
            placeholderTextColor={theme.colors.onSurfaceVariant}
            style={styles.taskInput}
            multiline
            textAlignVertical="top"
            maxLength={8000}
            accessibilityLabel={isRu ? 'Описание задачи' : 'Task description'}
          />

          {suggestions.length > 0 && (
            <View style={styles.suggestionsSection}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{isRu ? 'Быстрые уточнения' : 'Quick refinements'}</Text>
                <Pressable onPress={() => setShowAllSuggestions(value => !value)}>
                  <Text style={styles.showMore}>{showAllSuggestions ? (isRu ? 'Свернуть' : 'Less') : (isRu ? 'Ещё' : 'More')}</Text>
                </Pressable>
              </View>
              <View style={styles.suggestions}>
                {visibleSuggestions.map(suggestion => (
                  <Pressable key={suggestion} onPress={() => addSuggestion(suggestion)} style={styles.suggestionChip} accessibilityRole="button">
                    <Icon source="plus" size={14} color={theme.colors.onSurfaceVariant} />
                    <Text style={styles.suggestionText}>{suggestion}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          {FILE_TOOLS.has(toolId) && (
            <View style={styles.tipCard}>
              <Icon source="paperclip" size={19} color={theme.colors.primary} />
              <Text style={styles.tipText}>
                {isRu
                  ? 'Нужен файл? Открой чат и прикрепи PDF, документ или изображение через кнопку «+».'
                  : 'Need a file? Open the chat and attach a PDF, document or image with the “+” button.'}
              </Text>
            </View>
          )}

          {MEDIA_TOOLS.has(toolId) && (
            <View style={styles.tipCard}>
              <Icon source="lightbulb-outline" size={19} color={theme.colors.primary} />
              <Text style={styles.tipText}>
                {isRu
                  ? 'Сначала подготовим подробное задание и параметры в чате Ondrix. Внешняя генерация изображений и видео пока не подключена.'
                  : 'First, prepare a detailed brief and settings in Ondrix chat. External image and video generation is not connected yet.'}
              </Text>
            </View>
          )}

          <View style={styles.workflowCard}>
            <View style={styles.workflowStep}>
              <View style={styles.stepNumber}><Text style={styles.stepNumberText}>1</Text></View>
              <View style={styles.stepCopy}>
                <Text style={styles.stepTitle}>{isRu ? 'Уточни детали' : 'Add details'}</Text>
                <Text style={styles.stepText}>{isRu ? 'Добавь требования и выбери быстрые уточнения.' : 'Add requirements and choose quick refinements.'}</Text>
              </View>
            </View>
            <View style={styles.stepDivider} />
            <View style={styles.workflowStep}>
              <View style={styles.stepNumber}><Text style={styles.stepNumberText}>2</Text></View>
              <View style={styles.stepCopy}>
                <Text style={styles.stepTitle}>{isRu ? 'Продолжи в чате' : 'Continue in chat'}</Text>
                <Text style={styles.stepText}>{isRu ? 'Ondrix получит выбранный сценарий и твои требования.' : 'Ondrix receives the selected workflow and your requirements.'}</Text>
              </View>
            </View>
          </View>
        </ScrollView>

        <View style={styles.bottomBar}>
          <Pressable
            onPress={startInChat}
            style={({pressed}) => [styles.primaryButton, pressed && styles.primaryButtonPressed]}
            accessibilityRole="button">
            <Text style={styles.primaryButtonText}>{isRu ? 'Продолжить в чате' : 'Continue in chat'}</Text>
            <Icon source="arrow-up-right" size={19} color={theme.colors.onPrimary} />
          </Pressable>
          <Text style={styles.footerText}>
            {isRu ? 'Откроется новый диалог с уже подготовленным запросом.' : 'A new chat will open with your prepared prompt.'}
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const createStyles = (theme: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    root: {flex: 1, backgroundColor: theme.colors.background},
    flex: {flex: 1},
    topBar: {minHeight: 58, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.colors.outlineVariant},
    backButton: {width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: theme.colors.surfaceVariant},
    brandMark: {width: 32, height: 32, borderRadius: 9},
    topBarCopy: {flex: 1, minWidth: 0, gap: 1},
    brandName: {color: theme.colors.onSurface, fontSize: 15, fontWeight: '700'},
    topBarCaption: {color: theme.colors.onSurfaceVariant, fontSize: 11},
    topBarIcon: {width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: theme.colors.primaryContainer},
    content: {paddingHorizontal: 18, paddingTop: 18, paddingBottom: 24, gap: 17},
    hero: {borderRadius: 22, overflow: 'hidden', backgroundColor: theme.colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant},
    heroImage: {width: '100%', height: 178, backgroundColor: theme.colors.surfaceVariant},
    heroFallback: {height: 146, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.primaryContainer},
    heroText: {padding: 17, gap: 6},
    eyebrow: {color: theme.colors.primary, fontSize: 10, fontWeight: '800', letterSpacing: 1.15},
    title: {color: theme.colors.onSurface, fontSize: 23, lineHeight: 29, fontWeight: '700', letterSpacing: -0.5},
    description: {color: theme.colors.onSurfaceVariant, fontSize: 13, lineHeight: 19},
    sectionHeader: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10},
    sectionTitle: {color: theme.colors.onSurface, fontSize: 15, fontWeight: '700'},
    optional: {color: theme.colors.onSurfaceVariant, fontSize: 11},
    taskInput: {minHeight: 126, maxHeight: 230, paddingHorizontal: 14, paddingVertical: 13, borderRadius: 17, backgroundColor: theme.colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant, color: theme.colors.onSurface, fontSize: 14, lineHeight: 21},
    suggestionsSection: {gap: 9},
    showMore: {color: theme.colors.primary, fontSize: 12, fontWeight: '600'},
    suggestions: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
    suggestionChip: {minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, borderRadius: 17, backgroundColor: theme.colors.surfaceVariant, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant},
    suggestionText: {color: theme.colors.onSurfaceVariant, fontSize: 11, fontWeight: '600'},
    tipCard: {flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 13, borderRadius: 16, backgroundColor: theme.colors.primaryContainer, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant},
    tipText: {flex: 1, color: theme.colors.onSurface, fontSize: 12, lineHeight: 18},
    workflowCard: {padding: 15, borderRadius: 17, backgroundColor: theme.colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant, gap: 12},
    workflowStep: {flexDirection: 'row', alignItems: 'flex-start', gap: 10},
    stepNumber: {width: 25, height: 25, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: theme.colors.primaryContainer},
    stepNumberText: {color: theme.colors.primary, fontSize: 12, fontWeight: '800'},
    stepCopy: {flex: 1, gap: 3},
    stepTitle: {color: theme.colors.onSurface, fontSize: 13, fontWeight: '700'},
    stepText: {color: theme.colors.onSurfaceVariant, fontSize: 12, lineHeight: 17},
    stepDivider: {height: StyleSheet.hairlineWidth, backgroundColor: theme.colors.outlineVariant, marginLeft: 35},
    bottomBar: {paddingHorizontal: 18, paddingTop: 10, paddingBottom: 8, gap: 7, backgroundColor: theme.colors.background, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.colors.outlineVariant},
    primaryButton: {minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, borderRadius: 17, backgroundColor: theme.colors.primary},
    primaryButtonPressed: {opacity: 0.88},
    primaryButtonText: {color: theme.colors.onPrimary, fontSize: 14, fontWeight: '700'},
    footerText: {color: theme.colors.onSurfaceVariant, fontSize: 10, textAlign: 'center'},
  });
