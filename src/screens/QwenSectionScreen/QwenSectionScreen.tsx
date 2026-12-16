import React, {useMemo} from 'react';
import {Pressable, ScrollView, StyleSheet, View} from 'react-native';
import {Icon, Text} from 'react-native-paper';
import {SafeAreaView} from 'react-native-safe-area-context';

import {HeaderLeft} from '../../components/HeaderLeft/HeaderLeft';
import {useTheme} from '../../hooks';
import {chatSessionStore, uiStore} from '../../store';
import {ROUTES} from '../../utils/navigationConstants';

type ScreenProps = {route: {name: string}; navigation: any};
type PromptCard = {
  id: string;
  titleRu: string;
  titleEn: string;
  descriptionRu: string;
  descriptionEn: string;
  icon: string;
  promptRu: string;
  promptEn: string;
};

const CREATE_CARDS: PromptCard[] = [
  {id:'research',titleRu:'Глубокое исследование',titleEn:'Deep Research',descriptionRu:'Разобрать тему и собрать выводы',descriptionEn:'Explore a topic and organize findings',icon:'school-outline',promptRu:'Проведи глубокое исследование по теме: ',promptEn:'Research this topic in depth: '},
  {id:'image',titleRu:'Изображение',titleEn:'Image Generation',descriptionRu:'Подготовить визуальную идею',descriptionEn:'Develop a visual concept',icon:'image-outline',promptRu:'Помоги создать изображение по описанию: ',promptEn:'Help me create an image from this description: '},
  {id:'video',titleRu:'Видео',titleEn:'Video Generation',descriptionRu:'Сценарий и раскадровка',descriptionEn:'Script and storyboard',icon:'movie-outline',promptRu:'Создай концепцию, сценарий и раскадровку видео на тему: ',promptEn:'Create a video concept, script and storyboard about: '},
  {id:'artifacts',titleRu:'Документ',titleEn:'Artifacts',descriptionRu:'Отчёт, план или презентация',descriptionEn:'A report, plan or presentation',icon:'file-document-outline',promptRu:'Подготовь структурированный документ по теме: ',promptEn:'Prepare a structured document about: '},
  {id:'website',titleRu:'Веб-проект',titleEn:'Web Project',descriptionRu:'Спроектировать сайт и интерфейс',descriptionEn:'Plan a website and its interface',icon:'web',promptRu:'Спроектируй и создай сайт для: ',promptEn:'Design and build a website for: '},
  {id:'code',titleRu:'Программирование',titleEn:'Code',descriptionRu:'Разобрать задачу и написать код',descriptionEn:'Solve a task and write code',icon:'code-braces',promptRu:'Помоги решить задачу программирования: ',promptEn:'Help me solve this programming task: '},
];

const PULSE_CARDS: PromptCard[] = [
  {id:'learn',titleRu:'Узнать новое',titleEn:'Learn something new',descriptionRu:'Объяснение сложной темы простыми словами',descriptionEn:'Make a complex topic easy to understand',icon:'lightbulb-outline',promptRu:'Объясни простыми словами тему: ',promptEn:'Explain this topic in simple terms: '},
  {id:'plan',titleRu:'Составить план',titleEn:'Make a plan',descriptionRu:'Пошаговый план с приоритетами',descriptionEn:'A step-by-step plan with priorities',icon:'calendar-check-outline',promptRu:'Составь пошаговый план для: ',promptEn:'Create a step-by-step plan for: '},
  {id:'ideas',titleRu:'Найти идеи',titleEn:'Find ideas',descriptionRu:'Необычные варианты и направления',descriptionEn:'Fresh options and directions',icon:'creation-outline',promptRu:'Предложи необычные идеи для: ',promptEn:'Suggest original ideas for: '},
  {id:'analyze',titleRu:'Разобрать материал',titleEn:'Analyze material',descriptionRu:'Вытащить главное из файла или текста',descriptionEn:'Extract the key points from a file or text',icon:'text-box-search-outline',promptRu:'Проанализируй материал и выдели главное: ',promptEn:'Analyze this material and extract the key points: '},
];

const COMMUNITY_CARDS: PromptCard[] = [
  {id:'study',titleRu:'Учёба и знания',titleEn:'Learning',descriptionRu:'Учебные маршруты, объяснения и практика',descriptionEn:'Learning paths, explanations and practice',icon:'school-outline',promptRu:'Составь персональный учебный маршрут по теме: ',promptEn:'Create a personal learning path for: '},
  {id:'work',titleRu:'Работа и проекты',titleEn:'Work and projects',descriptionRu:'Идеи, документы и рабочие процессы',descriptionEn:'Ideas, documents and workflows',icon:'briefcase-outline',promptRu:'Помоги организовать рабочий проект: ',promptEn:'Help me organize a work project: '},
];

export const QwenSectionScreen: React.FC<ScreenProps> = ({route, navigation}) => {
  const theme = useTheme();
  const isRu = uiStore.language === 'ru';
  const styles = useMemo(() => createStyles(theme), [theme]);
  const section = route.name;
  const isCreate = section === ROUTES.CREATE;
  const isPulse = section === ROUTES.PULSE;
  const isCommunity = section === ROUTES.COMMUNITY;
  const isLibrary = section === ROUTES.LIBRARY;
  const title = isCreate ? (isRu ? 'Создать' : 'Create')
    : isPulse ? (isRu ? 'Лента' : 'Pulse')
    : isCommunity ? (isRu ? 'Сообщество' : 'Community')
    : (isRu ? 'Моя библиотека' : 'My Library');
  const subtitle = isCreate ? (isRu ? 'Инструменты для идей и проектов' : 'Tools for ideas and projects')
    : isPulse ? (isRu ? 'Подборки, которые помогают начать' : 'Curated prompts to get started')
    : isCommunity ? (isRu ? 'Полезные сценарии для общих задач' : 'Useful scenarios for shared work')
    : (isRu ? 'Закреплённые диалоги и важные материалы' : 'Pinned conversations and useful material');
  const cards = isCreate ? CREATE_CARDS : isPulse ? PULSE_CARDS : COMMUNITY_CARDS;
  const pinnedSessions = chatSessionStore.sessions.filter(session => session.pinned);

  const startPrompt = (prompt: string) => {
    chatSessionStore.resetActiveSession();
    navigation.navigate(ROUTES.CHAT, {qwenPrompt: prompt, qwenRequestId: Date.now()});
  };
  const openSession = async (sessionId: string) => {
    await chatSessionStore.setActiveSession(sessionId);
    navigation.navigate(ROUTES.CHAT);
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <HeaderLeft />
        <View style={styles.topBarTitle}>
          <Text style={styles.topBarHeading}>Ondrix</Text>
          <Text style={styles.topBarSubheading}>{title}</Text>
        </View>
        <Pressable onPress={() => navigation.navigate(ROUTES.CREATE)} accessibilityRole="button" accessibilityLabel={isRu ? 'Открыть создание' : 'Open Create'} style={styles.topBarAction}>
          <Icon source="plus" size={21} color={theme.colors.onSurface} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.pageIntro}>
          <Text accessibilityRole="header" style={styles.pageTitle}>{title}</Text>
          <Text style={styles.pageSubtitle}>{subtitle}</Text>
        </View>
        {isLibrary ? (
          pinnedSessions.length > 0 ? (
            <View style={styles.libraryList}>
              {pinnedSessions.map(session => (
                <Pressable key={session.id} style={styles.libraryRow} onPress={() => openSession(session.id)} accessibilityRole="button">
                  <View style={styles.libraryIcon}><Icon source="message-text-outline" size={20} color={theme.colors.primary} /></View>
                  <View style={styles.libraryCopy}>
                    <Text numberOfLines={2} style={styles.cardTitle}>{session.title || (isRu ? 'Новый чат' : 'New chat')}</Text>
                    <Text style={styles.cardDescription}>{isRu ? 'Закреплённый диалог' : 'Pinned conversation'}</Text>
                  </View>
                  <Icon source="chevron-right" size={20} color={theme.colors.onSurfaceVariant} />
                </Pressable>
              ))}
            </View>
          ) : (
            <View style={styles.emptyLibrary}>
              <View style={styles.emptyLibraryIcon}><Icon source="bookmark-outline" size={28} color={theme.colors.primary} /></View>
              <Text style={styles.emptyLibraryTitle}>{isRu ? 'Библиотека пока пуста' : 'Your library is empty'}</Text>
              <Text style={styles.cardDescription}>{isRu ? 'Закрепляй важные диалоги через меню чата — они появятся здесь.' : 'Pin important conversations from the chat menu to keep them here.'}</Text>
            </View>
          )
        ) : (
          <>
            {isCommunity && (
              <View style={styles.noticeCard}>
                <Icon source="information-outline" size={18} color={theme.colors.primary} />
                <Text style={styles.noticeText}>
                  {isRu ? 'Публичная лента сообщества требует отдельного API. Сейчас здесь доступны локальные сценарии, которые можно сразу открыть в чате.' : 'The public community feed needs a dedicated API. For now, this section offers local scenarios you can open directly in chat.'}
                </Text>
              </View>
            )}
            <View style={styles.cardGrid}>
              {cards.map(card => (
                <Pressable key={card.id} style={({pressed}) => [styles.actionCard, pressed && styles.actionCardPressed]} onPress={() => startPrompt(isRu ? card.promptRu : card.promptEn)} accessibilityRole="button" accessibilityLabel={isRu ? card.titleRu : card.titleEn}>
                  <View style={styles.actionIcon}><Icon source={card.icon} size={21} color={theme.colors.primary} /></View>
                  <Text style={styles.cardTitle}>{isRu ? card.titleRu : card.titleEn}</Text>
                  <Text style={styles.cardDescription}>{isRu ? card.descriptionRu : card.descriptionEn}</Text>
                  <View style={styles.cardArrow}><Icon source="arrow-up-right" size={17} color={theme.colors.onSurfaceVariant} /></View>
                </Pressable>
              ))}
            </View>
          </>
        )}
        {isPulse && (
          <View style={styles.pulseFooter}>
            <Text style={styles.pulseFooterTitle}>{isRu ? 'Продолжай исследовать' : 'Keep exploring'}</Text>
            <Text style={styles.cardDescription}>{isRu ? 'Выбери сценарий — Ondrix подготовит запрос, а ты сможешь уточнить его перед отправкой.' : 'Choose a scenario. Ondrix prepares the prompt so you can refine it before sending.'}</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const createStyles = (theme: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    root: {flex: 1, backgroundColor: theme.colors.background},
    topBar: {minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.colors.outlineVariant},
    topBarTitle: {flex: 1, minWidth: 0},
    topBarHeading: {color: theme.colors.onSurface, fontSize: 16, fontWeight: '700'},
    topBarSubheading: {color: theme.colors.onSurfaceVariant, fontSize: 11, marginTop: 1},
    topBarAction: {width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.surfaceVariant, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant},
    content: {paddingHorizontal: 18, paddingTop: 22, paddingBottom: 30, gap: 18},
    pageIntro: {gap: 6, marginBottom: 3},
    pageTitle: {color: theme.colors.onBackground, fontSize: 27, lineHeight: 34, fontWeight: '700', letterSpacing: -0.7},
    pageSubtitle: {color: theme.colors.onSurfaceVariant, fontSize: 14, lineHeight: 20},
    cardGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between'},
    actionCard: {width: '48%', minHeight: 146, padding: 14, borderRadius: 18, backgroundColor: theme.colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant, gap: 8},
    actionCardPressed: {backgroundColor: theme.colors.primaryContainer, opacity: 0.9},
    actionIcon: {width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.primaryContainer},
    cardTitle: {color: theme.colors.onSurface, fontSize: 14, lineHeight: 19, fontWeight: '700'},
    cardDescription: {color: theme.colors.onSurfaceVariant, fontSize: 12, lineHeight: 17},
    cardArrow: {position: 'absolute', right: 12, bottom: 10},
    noticeCard: {flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 13, borderRadius: 16, backgroundColor: theme.colors.surfaceVariant, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant},
    noticeText: {flex: 1, color: theme.colors.onSurfaceVariant, fontSize: 12, lineHeight: 18},
    libraryList: {gap: 8},
    libraryRow: {minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 13, paddingVertical: 10, borderRadius: 16, backgroundColor: theme.colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant},
    libraryIcon: {width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.primaryContainer},
    libraryCopy: {flex: 1, minWidth: 0, gap: 3},
    emptyLibrary: {alignItems: 'center', justifyContent: 'center', gap: 10, padding: 28, borderRadius: 20, backgroundColor: theme.colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant},
    emptyLibraryIcon: {width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.primaryContainer},
    emptyLibraryTitle: {color: theme.colors.onSurface, fontSize: 17, fontWeight: '700'},
    pulseFooter: {padding: 16, borderRadius: 17, backgroundColor: theme.colors.surfaceVariant, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant, gap: 6},
    pulseFooterTitle: {color: theme.colors.onSurface, fontSize: 15, fontWeight: '700'},
  });
