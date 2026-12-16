import React, {useEffect, useMemo, useState} from 'react';
import {Image, Pressable, ScrollView, StyleSheet, TextInput, View} from 'react-native';
import {Icon, Text} from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {SafeAreaView} from 'react-native-safe-area-context';

import {HeaderLeft} from '../../components/HeaderLeft/HeaderLeft';
import {useTheme} from '../../hooks';
import {chatSessionStore, uiStore} from '../../store';
import {ROUTES} from '../../utils/navigationConstants';
import {OndrixLogo} from '../../assets/icons';

type ScreenProps = any;
type PromptCard = {
  id: string;
  titleRu: string;
  titleEn: string;
  descriptionRu: string;
  descriptionEn: string;
  icon: string;
  promptRu: string;
  promptEn: string;
  image?: any;
};

type LibraryProject = {
  id: string;
  name: string;
  instructions?: string;
  memoryScope?: 'project' | 'all';
};

const PROJECTS_STORAGE_KEY = 'ondrix.qwen.projects.v1';

const CREATE_CARDS: PromptCard[] = [
  {id:'research',titleRu:'Глубокое исследование',titleEn:'Deep Research',descriptionRu:'Изучить тему, сравнить источники и собрать выводы',descriptionEn:'Research a topic, compare sources and synthesize findings',icon:'book-search-outline',image:require('../../assets/qwen/ic_bar_deep_research.webp'),promptRu:'Проведи глубокое исследование по теме. Сначала составь план, затем разберись в вопросе, сравни факты и оформи выводы со списком источников: ',promptEn:'Research this topic in depth. Start with a plan, compare evidence, and present structured findings with sources: '},
  {id:'voice',titleRu:'Голосовой режим',titleEn:'Voice mode',descriptionRu:'Говори — Ondrix распознает речь на устройстве',descriptionEn:'Speak and let Ondrix transcribe your voice on-device',icon:'waveform',image:require('../../assets/qwen/omni_entrance.webp'),promptRu:'',promptEn:''},
  {id:'image',titleRu:'Создать изображение',titleEn:'Create an image',descriptionRu:'Сформировать точный визуальный промпт и концепцию',descriptionEn:'Build a detailed visual prompt and concept',icon:'image-outline',image:require('../../assets/qwen/ic_bar_image.webp'),promptRu:'Помоги разработать визуальную концепцию и подробный промпт для изображения: ',promptEn:'Develop a visual concept and a detailed image-generation prompt for: '},
  {id:'image-edit',titleRu:'Редактировать изображение',titleEn:'Edit an image',descriptionRu:'Продумать правки, стиль и композицию',descriptionEn:'Plan edits, style and composition',icon:'image-edit-outline',image:require('../../assets/qwen/ic_bar_image_edit.webp'),promptRu:'Помоги составить точное задание на редактирование изображения. Сохрани исходную композицию, если я отдельно не попрошу её изменить. Что нужно изменить: ',promptEn:'Help me write a precise image-editing brief. Preserve the original composition unless I ask otherwise. Changes needed: '},
  {id:'video',titleRu:'Создать видео',titleEn:'Create a video',descriptionRu:'Сценарий, сцены и раскадровка',descriptionEn:'Script, scenes and storyboard',icon:'movie-open-outline',image:require('../../assets/qwen/ic_bar_video.webp'),promptRu:'Разработай концепцию видео: сценарий, сцены, раскадровку, движение камеры и визуальный стиль для темы: ',promptEn:'Develop a video concept with script, scenes, storyboard, camera movement and visual direction for: '},
  {id:'artifacts',titleRu:'Документы и файлы',titleEn:'Documents and files',descriptionRu:'Отчёты, планы, таблицы и структурированные материалы',descriptionEn:'Reports, plans, tables and structured material',icon:'file-document-multiple-outline',image:require('../../assets/qwen/ic_bar_artifacts.webp'),promptRu:'Подготовь профессиональный структурированный документ по теме. Сначала предложи структуру, затем заполни разделы: ',promptEn:'Prepare a professional structured document. Propose the outline, then write each section about: '},
  {id:'slides',titleRu:'Презентация',titleEn:'Presentation',descriptionRu:'План слайдов, тезисы и заметки выступающего',descriptionEn:'Slide outline, key points and speaker notes',icon:'presentation',image:require('../../assets/qwen/ic_bar_artifacts.webp'),promptRu:'Создай структуру презентации: цель, аудитория, последовательность слайдов, тезисы, предложения по визуалам и заметки докладчика. Тема: ',promptEn:'Create a presentation outline with audience, slide sequence, key points, visual suggestions and speaker notes. Topic: '},
  {id:'website',titleRu:'Веб-разработка',titleEn:'Web development',descriptionRu:'Архитектура сайта, интерфейс и код',descriptionEn:'Website architecture, interface and code',icon:'web',image:require('../../assets/qwen/ic_bar_web_dev.webp'),promptRu:'Спроектируй веб-проект: опиши структуру, пользовательские сценарии, дизайн-систему и затем подготовь рабочий код для: ',promptEn:'Design a web project: define structure, user flows and design system, then produce working code for: '},
  {id:'travel',titleRu:'План поездки',titleEn:'Travel planner',descriptionRu:'Маршрут, места, логистика и бюджет',descriptionEn:'Routes, places, logistics and budget',icon:'airplane',image:require('../../assets/qwen/ic_bar_travel.webp'),promptRu:'Составь подробный план поездки с маршрутом, интересными местами, логистикой, временем на посещение и ориентировочным бюджетом: ',promptEn:'Create a detailed travel plan with route, places, logistics, visit times and estimated budget: '},
  {id:'pdf',titleRu:'PDF и документы',titleEn:'PDF and documents',descriptionRu:'Разобрать загруженный файл и извлечь главное',descriptionEn:'Analyze an uploaded file and extract key points',icon:'file-pdf-box',image:require('../../assets/qwen/ic_bar_artifacts.webp'),promptRu:'Проанализируй прикреплённый документ. Сохрани его структуру и терминологию, выдели ключевые положения, ограничения и выводы.',promptEn:'Analyze the attached document. Preserve its structure and terminology, then extract the key points, constraints and conclusions.'},
  {id:'podcast',titleRu:'Подкаст',titleEn:'Podcast',descriptionRu:'Тема выпуска, план и диалог ведущих',descriptionEn:'Episode concept, outline and host dialogue',icon:'podcast',image:require('../../assets/qwen/ic_bar_book.webp'),promptRu:'Разработай подкаст по теме: идея выпуска, целевая аудитория, план сегментов, вопросы и естественный диалог ведущих: ',promptEn:'Develop a podcast episode: concept, audience, segment outline, questions and natural host dialogue about: '},
  {id:'code',titleRu:'Программирование',titleEn:'Coding',descriptionRu:'Архитектура решения, реализация и проверка',descriptionEn:'Solution architecture, implementation and checks',icon:'code-braces',image:require('../../assets/qwen/ic_bar_web_dev.webp'),promptRu:'Помоги решить задачу программирования. Сначала уточни требования и предложи архитектуру, затем напиши полный код с обработкой ошибок и тестами: ',promptEn:'Help solve this programming task. Clarify requirements, propose an architecture, then write complete code with error handling and tests: '},
  {id:'project',titleRu:'Рабочий проект',titleEn:'Project workspace',descriptionRu:'Цели, этапы, файлы и рабочий план',descriptionEn:'Goals, milestones, files and a working plan',icon:'folder-star-outline',promptRu:'Помоги организовать рабочий проект: сформулируй цель, границы, этапы, риски, результаты и структуру рабочих материалов: ',promptEn:'Help organize a project: define its goal, scope, milestones, risks, deliverables and working-material structure: '},
];

const PULSE_CARDS: PromptCard[] = [
  {id:'learn',titleRu:'Узнать новое',titleEn:'Learn something new',descriptionRu:'Понятное объяснение сложной темы',descriptionEn:'A clear explanation of a complex topic',icon:'lightbulb-on-outline',image:require('../../assets/qwen/pulse1.webp'),promptRu:'Объясни простыми словами тему, затем приведи точный пример и короткую проверку понимания: ',promptEn:'Explain this topic clearly, give a concrete example and finish with a short comprehension check: '},
  {id:'ideas',titleRu:'Идеи дня',titleEn:'Ideas of the day',descriptionRu:'Необычные концепции и направления',descriptionEn:'Unusual concepts and directions',icon:'creation-outline',image:require('../../assets/qwen/pulse2.webp'),promptRu:'Предложи 10 небанальных идей для: ',promptEn:'Suggest 10 non-obvious ideas for: '},
  {id:'analyze',titleRu:'Разобрать материал',titleEn:'Analyze material',descriptionRu:'Суть, аргументы и спорные места',descriptionEn:'Key points, arguments and open questions',icon:'text-box-search-outline',image:require('../../assets/qwen/pulse3.webp'),promptRu:'Проанализируй материал: выдели главную мысль, факты, аргументы, противоречия и выводы: ',promptEn:'Analyze this material: extract the main idea, facts, arguments, contradictions and conclusions: '},
  {id:'plan',titleRu:'Составить план',titleEn:'Build a plan',descriptionRu:'Пошаговые действия с приоритетами',descriptionEn:'Prioritized step-by-step actions',icon:'calendar-check-outline',image:require('../../assets/qwen/pulse4.webp'),promptRu:'Составь реалистичный пошаговый план с приоритетами, сроками и критериями результата для: ',promptEn:'Create a realistic step-by-step plan with priorities, milestones and success criteria for: '},
  {id:'travel',titleRu:'Открыть новое место',titleEn:'Discover a place',descriptionRu:'Подобрать направления и сценарии поездки',descriptionEn:'Find destinations and trip ideas',icon:'map-marker-radius-outline',image:require('../../assets/qwen/pulse5.webp'),promptRu:'Предложи интересные направления для поездки и сравни их по атмосфере, логистике и бюджету: ',promptEn:'Suggest interesting destinations and compare their atmosphere, logistics and budget: '},
];

const CREATE_CARD_CATEGORIES: Record<string, string> = {
  research: 'research', pdf: 'research',
  image: 'media', 'image-edit': 'media', video: 'media', podcast: 'media',
  artifacts: 'work', slides: 'work', website: 'work', travel: 'work',
  code: 'work', project: 'work',
};

const CREATE_FILTERS = [
  {id:'all',ru:'Все инструменты',en:'All tools'},
  {id:'research',ru:'Исследования',en:'Research'},
  {id:'media',ru:'Медиа',en:'Media'},
  {id:'work',ru:'Работа',en:'Work'},
];

const COMMUNITY_CARDS: PromptCard[] = [
  {id:'study',titleRu:'Учёба и знания',titleEn:'Learning',descriptionRu:'Учебные маршруты, объяснения и практика',descriptionEn:'Learning paths, explanations and practice',icon:'school-outline',promptRu:'Составь учебный маршрут по теме с уровнями сложности, практикой и проверкой знаний: ',promptEn:'Create a learning path with difficulty levels, practice and knowledge checks for: '},
  {id:'work',titleRu:'Работа и проекты',titleEn:'Work and projects',descriptionRu:'Идеи, документы и рабочие процессы',descriptionEn:'Ideas, documents and workflows',icon:'briefcase-outline',promptRu:'Помоги организовать рабочий процесс или проект: ',promptEn:'Help organize this workflow or project: '},
  {id:'makers',titleRu:'Разработчикам',titleEn:'For makers',descriptionRu:'Продукты, код и технические решения',descriptionEn:'Products, code and technical decisions',icon:'code-tags',promptRu:'Выступи техническим напарником: помоги спроектировать и проверить решение для задачи: ',promptEn:'Act as a technical partner and help design and validate a solution for: '},
  {id:'creative',titleRu:'Творчество',titleEn:'Creative work',descriptionRu:'Тексты, визуальные идеи и сценарии',descriptionEn:'Writing, visual ideas and scripts',icon:'palette-outline',promptRu:'Предложи несколько творческих направлений и разработай лучшее из них для: ',promptEn:'Suggest several creative directions and develop the strongest one for: '},
  {id:'research',titleRu:'Исследования',titleEn:'Research',descriptionRu:'Вопросы, гипотезы и системный анализ',descriptionEn:'Questions, hypotheses and systematic analysis',icon:'flask-outline',image:require('../../assets/qwen/ic_bar_deep_research.webp'),promptRu:'Помоги сформулировать исследовательский вопрос, гипотезы и метод анализа для: ',promptEn:'Help formulate a research question, hypotheses and an analysis method for: '},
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
  const [selectedToolCategory, setSelectedToolCategory] = useState('all');
  const visibleCards = isCreate && selectedToolCategory !== 'all'
    ? cards.filter(card => CREATE_CARD_CATEGORIES[card.id] === selectedToolCategory)
    : cards;
  const pinnedSessions = chatSessionStore.sessions.filter(session => session.pinned);
  const [savedProjects, setSavedProjects] = useState<LibraryProject[]>([]);
  const [libraryQuery, setLibraryQuery] = useState('');
  const normalizedLibraryQuery = libraryQuery.trim().toLocaleLowerCase();
  const visibleProjects = normalizedLibraryQuery
    ? savedProjects.filter(project => `${project.name} ${project.instructions ?? ''}`.toLocaleLowerCase().includes(normalizedLibraryQuery))
    : savedProjects;
  const visiblePinnedSessions = normalizedLibraryQuery
    ? pinnedSessions.filter(session => (session.title ?? '').toLocaleLowerCase().includes(normalizedLibraryQuery))
    : pinnedSessions;
  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(PROJECTS_STORAGE_KEY)
      .then(raw => {
        if (!mounted || !raw) return;
        const parsed: unknown = JSON.parse(raw);
        if (!Array.isArray(parsed)) return;
        const safeProjects = parsed.filter(
          (item): item is LibraryProject =>
            !!item &&
            typeof item.id === 'string' &&
            typeof item.name === 'string',
        );
        setSavedProjects(safeProjects);
      })
      .catch(error => {
        console.warn('[Ondrix Library] Could not load projects:', error);
      });
    return () => { mounted = false; };
  }, []);

  const openProject = (project: LibraryProject) => {
    chatSessionStore.resetActiveSession();
    const prompt = [
      isRu ? `Продолжим проект «${project.name}».` : `Continue the project “${project.name}”.`,
      project.instructions ? (isRu ? `Инструкции: ${project.instructions}` : `Instructions: ${project.instructions}`) : '',
      isRu ? 'Кратко напомни цель проекта и предложи следующий шаг.' : 'Briefly restate the project goal and suggest the next step.',
    ].filter(Boolean).join('\n\n');
    navigation.navigate(ROUTES.CHAT, {qwenPrompt: prompt, qwenRequestId: Date.now()});
  };

  const openTool = (card: PromptCard) => {
    if (card.id === 'voice') {
      navigation.navigate(ROUTES.VOICE);
      return;
    }
    navigation.navigate(ROUTES.TOOL, {
      toolId: card.id,
      title: isRu ? card.titleRu : card.titleEn,
      description: isRu ? card.descriptionRu : card.descriptionEn,
      prompt: isRu ? card.promptRu : card.promptEn,
      icon: card.icon,
    });
  };
  const openSession = async (sessionId: string) => {
    await chatSessionStore.setActiveSession(sessionId);
    navigation.navigate(ROUTES.CHAT);
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <HeaderLeft />
        <OndrixLogo width={34} height={34} accessibilityLabel="Ondrix" accessibilityRole="image" />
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
        {isCreate && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
            {CREATE_FILTERS.map(filter => {
              const selected = selectedToolCategory === filter.id;
              return (
                <Pressable
                  key={filter.id}
                  onPress={() => setSelectedToolCategory(filter.id)}
                  accessibilityRole="button"
                  accessibilityState={{selected}}
                  style={[styles.filterChip, selected && styles.filterChipActive]}>
                  <Text style={[styles.filterChipText, selected && styles.filterChipTextActive]}>
                    {isRu ? filter.ru : filter.en}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}
        {isLibrary ? (
          <>
            <View style={styles.librarySearch}>
              <Icon source="magnify" size={19} color={theme.colors.onSurfaceVariant} />
              <TextInput
                value={libraryQuery}
                onChangeText={setLibraryQuery}
                placeholder={isRu ? 'Поиск в библиотеке' : 'Search library'}
                placeholderTextColor={theme.colors.onSurfaceVariant}
                style={styles.librarySearchInput}
                returnKeyType="search"
                accessibilityLabel={isRu ? 'Поиск в библиотеке' : 'Search library'}
              />
              {libraryQuery.length > 0 && (
                <Pressable onPress={() => setLibraryQuery('')} style={styles.libraryClearButton} accessibilityRole="button" accessibilityLabel={isRu ? 'Очистить поиск' : 'Clear search'}>
                  <Icon source="close" size={17} color={theme.colors.onSurfaceVariant} />
                </Pressable>
              )}
            </View>
            {visibleProjects.length > 0 || visiblePinnedSessions.length > 0 ? (
            <View style={styles.libraryGroups}>
              {visibleProjects.length > 0 && (
                <>
                  <Text style={styles.libraryGroupTitle}>{isRu ? 'Проекты' : 'Projects'}</Text>
                  {visibleProjects.map(project => (
                    <Pressable key={project.id} style={styles.libraryRow} onPress={() => openProject(project)} accessibilityRole="button">
                      <View style={styles.libraryIcon}><Icon source="folder-outline" size={20} color={theme.colors.primary} /></View>
                      <View style={styles.libraryCopy}>
                        <Text numberOfLines={1} style={styles.cardTitle}>{project.name}</Text>
                        <Text numberOfLines={2} style={styles.cardDescription}>
                          {project.instructions || (isRu ? 'Рабочее пространство' : 'Project workspace')}
                        </Text>
                      </View>
                      <Icon source="chevron-right" size={20} color={theme.colors.onSurfaceVariant} />
                    </Pressable>
                  ))}
                </>
              )}
              {visiblePinnedSessions.length > 0 && (
                <>
                  <Text style={styles.libraryGroupTitle}>{isRu ? 'Закреплённые диалоги' : 'Pinned conversations'}</Text>
                  {visiblePinnedSessions.map(session => (
                    <Pressable key={session.id} style={styles.libraryRow} onPress={() => openSession(session.id)} accessibilityRole="button">
                      <View style={styles.libraryIcon}><Icon source="message-text-outline" size={20} color={theme.colors.primary} /></View>
                      <View style={styles.libraryCopy}>
                        <Text numberOfLines={2} style={styles.cardTitle}>{session.title || (isRu ? 'Новый чат' : 'New chat')}</Text>
                        <Text style={styles.cardDescription}>{isRu ? 'Закреплённый диалог' : 'Pinned conversation'}</Text>
                      </View>
                      <Icon source="chevron-right" size={20} color={theme.colors.onSurfaceVariant} />
                    </Pressable>
                  ))}
                </>
              )}
            </View>
            ) : normalizedLibraryQuery ? (
              <View style={styles.emptyLibrary}>
                <View style={styles.emptyLibraryIcon}><Icon source="magnify-close" size={28} color={theme.colors.primary} /></View>
                <Text style={styles.emptyLibraryTitle}>{isRu ? 'Ничего не найдено' : 'No results found'}</Text>
                <Text style={styles.cardDescription}>{isRu ? 'Попробуй изменить поисковый запрос.' : 'Try a different search term.'}</Text>
              </View>
            ) : (
            <View style={styles.emptyLibrary}>
              <View style={styles.emptyLibraryIcon}><Icon source="bookmark-outline" size={28} color={theme.colors.primary} /></View>
              <Text style={styles.emptyLibraryTitle}>{isRu ? 'Библиотека пока пуста' : 'Your library is empty'}</Text>
              <Text style={styles.cardDescription}>
                {isRu ? 'Создавай проекты и закрепляй важные диалоги — они появятся здесь.' : 'Create projects and pin important conversations to keep them here.'}
              </Text>
            </View>
            )}
          </>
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
              {visibleCards.map(card => (
                <Pressable key={card.id} style={({pressed}) => [styles.actionCard, isPulse && styles.pulseActionCard, pressed && styles.actionCardPressed]} onPress={() => openTool(card)} accessibilityRole="button" accessibilityLabel={isRu ? card.titleRu : card.titleEn}>
                  {isPulse && card.image ? (
                    <Image source={card.image} resizeMode="cover" style={styles.pulseImage} />
                  ) : (
                    <View style={styles.actionIcon}>
                      {card.image ? <Image source={card.image} resizeMode="contain" style={styles.actionImage} /> : <Icon source={card.icon} size={21} color={theme.colors.primary} />}
                    </View>
                  )}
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
    qwenMark: {width: 34, height: 34, borderRadius: 10},
    topBarTitle: {flex: 1, minWidth: 0},
    topBarHeading: {color: theme.colors.onSurface, fontSize: 16, fontWeight: '700'},
    topBarSubheading: {color: theme.colors.onSurfaceVariant, fontSize: 11, marginTop: 1},
    topBarAction: {width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.surfaceVariant, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant},
    content: {paddingHorizontal: 18, paddingTop: 22, paddingBottom: 30, gap: 18},
    pageIntro: {gap: 6, marginBottom: 3},
    pageTitle: {color: theme.colors.onBackground, fontSize: 27, lineHeight: 34, fontWeight: '700', letterSpacing: -0.7},
    pageSubtitle: {color: theme.colors.onSurfaceVariant, fontSize: 14, lineHeight: 20},
    cardGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between'},
    filterRow: {flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 18},
    filterChip: {minHeight: 34, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 18, backgroundColor: theme.colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant},
    filterChipActive: {backgroundColor: theme.colors.primaryContainer, borderColor: theme.colors.primary},
    filterChipText: {color: theme.colors.onSurfaceVariant, fontSize: 12, fontWeight: '600'},
    filterChipTextActive: {color: theme.colors.primary},
    actionCard: {width: '48%', minHeight: 154, padding: 14, borderRadius: 18, backgroundColor: theme.colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant, gap: 8},
    actionCardPressed: {backgroundColor: theme.colors.primaryContainer, opacity: 0.9},
    pulseActionCard: {minHeight: 208, padding: 9, gap: 7},
    pulseImage: {width: '100%', height: 102, borderRadius: 12, backgroundColor: theme.colors.surfaceVariant},
    actionIcon: {width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.surfaceVariant, overflow: 'hidden'},
    actionImage: {width: 42, height: 42},
    cardTitle: {color: theme.colors.onSurface, fontSize: 14, lineHeight: 19, fontWeight: '700'},
    cardDescription: {color: theme.colors.onSurfaceVariant, fontSize: 12, lineHeight: 17},
    cardArrow: {position: 'absolute', right: 12, bottom: 10},
    noticeCard: {flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 13, borderRadius: 16, backgroundColor: theme.colors.surfaceVariant, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant},
    noticeText: {flex: 1, color: theme.colors.onSurfaceVariant, fontSize: 12, lineHeight: 18},
    librarySearch: {minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 13, borderRadius: 15, backgroundColor: theme.colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant},
    librarySearchInput: {flex: 1, minWidth: 0, paddingVertical: 8, color: theme.colors.onSurface, fontSize: 13},
    libraryClearButton: {width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center'},
    libraryGroups: {gap: 9},
    libraryGroupTitle: {color: theme.colors.onSurfaceVariant, fontSize: 12, fontWeight: '700', marginTop: 8, marginBottom: 2},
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
