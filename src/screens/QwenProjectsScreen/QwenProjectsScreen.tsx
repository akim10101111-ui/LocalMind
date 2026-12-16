import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Icon, Text} from 'react-native-paper';
import {SafeAreaView} from 'react-native-safe-area-context';

import {HeaderLeft} from '../../components/HeaderLeft/HeaderLeft';
import {useTheme} from '../../hooks';
import {chatSessionStore, uiStore} from '../../store';
import {ROUTES} from '../../utils/navigationConstants';
import {OndrixLogo} from '../../assets/icons';

type Project = {
  id: string;
  name: string;
  instructions: string;
  memoryScope: 'project' | 'all';
  createdAt: number;
  updatedAt: number;
};

type ScreenProps = any;

const STORAGE_KEY = 'ondrix.qwen.projects.v1';

export const QwenProjectsScreen: React.FC<ScreenProps> = ({navigation}) => {
  const theme = useTheme();
  const isRu = uiStore.language === 'ru';
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isEditorVisible, setIsEditorVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [draftInstructions, setDraftInstructions] = useState('');
  const [draftMemoryScope, setDraftMemoryScope] = useState<'project' | 'all'>('project');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then(raw => {
        if (!mounted) return;
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            const safeProjects = parsed.filter(
              (item): item is Project =>
                !!item &&
                typeof item.id === 'string' &&
                typeof item.name === 'string' &&
                typeof item.instructions === 'string' &&
                (item.memoryScope === 'project' || item.memoryScope === 'all') &&
                typeof item.createdAt === 'number' &&
                typeof item.updatedAt === 'number',
            );
            setProjects(safeProjects);
          }
        }
      })
      .catch(error => {
        console.warn('[Ondrix Projects] Could not restore projects:', error);
      })
      .finally(() => {
        if (mounted) setIsLoaded(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const persistProjects = useCallback(async (next: Project[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setProjects(next);
      return true;
    } catch (error) {
      console.warn('[Ondrix Projects] Could not save projects:', error);
      Alert.alert(
        isRu ? 'Не удалось сохранить проект' : 'Could not save project',
        isRu
          ? 'Проверь свободное место и попробуй ещё раз.'
          : 'Check available storage and try again.',
      );
      return false;
    }
  }, [isRu]);

  const openNewProject = () => {
    setEditingId(null);
    setDraftName('');
    setDraftInstructions('');
    setDraftMemoryScope('project');
    setIsEditorVisible(true);
  };

  const openEditProject = (project: Project) => {
    setEditingId(project.id);
    setDraftName(project.name);
    setDraftInstructions(project.instructions);
    setDraftMemoryScope(project.memoryScope);
    setIsEditorVisible(true);
  };

  const saveProject = async () => {
    const name = draftName.trim();
    if (!name || isSaving) return;
    setIsSaving(true);
    const now = Date.now();
    const existing = projects.find(project => project.id === editingId);
    const nextProject: Project = {
      id: existing?.id ?? `project-${now}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      instructions: draftInstructions.trim(),
      memoryScope: draftMemoryScope,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    const next = existing
      ? projects.map(project => project.id === existing.id ? nextProject : project)
      : [nextProject, ...projects];
    const saved = await persistProjects(next);
    setIsSaving(false);
    if (saved) setIsEditorVisible(false);
  };

  const deleteProject = (project: Project) => {
    Alert.alert(
      isRu ? 'Удалить проект?' : 'Delete project?',
      isRu
        ? `«${project.name}» будет удалён с этого устройства.`
        : `“${project.name}” will be removed from this device.`,
      [
        {text: isRu ? 'Отмена' : 'Cancel', style: 'cancel'},
        {
          text: isRu ? 'Удалить' : 'Delete',
          style: 'destructive',
          onPress: () => {
            void persistProjects(projects.filter(item => item.id !== project.id));
          },
        },
      ],
    );
  };

  const startProjectChat = (project: Project) => {
    chatSessionStore.resetActiveSession();
    const scopeNote = project.memoryScope === 'project'
      ? (isRu ? 'Используй контекст только в рамках этого проекта.' : 'Keep this context scoped to this project.')
      : (isRu ? 'Контекст проекта можно использовать и в других моих чатах.' : 'This project context may be reused in my other chats.');
    const prompt = [
      isRu ? `Начинаем работу над проектом «${project.name}».` : `Start working on the project “${project.name}”.`,
      project.instructions ? (isRu ? `Инструкции проекта: ${project.instructions}` : `Project instructions: ${project.instructions}`) : '',
      scopeNote,
      isRu ? 'Сначала кратко сформулируй цель и предложи следующий конкретный шаг.' : 'First summarize the goal and suggest the next concrete step.',
    ].filter(Boolean).join('\n\n');
    navigation.navigate(ROUTES.CHAT, {qwenPrompt: prompt, qwenRequestId: Date.now()});
  };

  const sortedProjects = [...projects].sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <HeaderLeft />
        <OndrixLogo width={34} height={34} accessibilityLabel="Ondrix" accessibilityRole="image" />
        <View style={styles.topBarTitle}>
          <Text style={styles.topBarHeading}>Ondrix</Text>
          <Text style={styles.topBarSubheading}>{isRu ? 'Проекты' : 'Projects'}</Text>
        </View>
        <Pressable
          onPress={openNewProject}
          accessibilityRole="button"
          accessibilityLabel={isRu ? 'Создать проект' : 'Create project'}
          style={styles.topBarAction}>
          <Icon source="plus" size={21} color={theme.colors.onSurface} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.intro}>
          <Text accessibilityRole="header" style={styles.title}>
            {isRu ? 'Рабочее пространство' : 'Your workspace'}
          </Text>
          <Text style={styles.subtitle}>
            {isRu
              ? 'Собирай инструкции и рабочий контекст отдельно для каждого проекта.'
              : 'Keep instructions and working context organized for each project.'}
          </Text>
        </View>

        <Pressable style={styles.createCard} onPress={openNewProject} accessibilityRole="button">
          <View style={styles.createIcon}>
            <Icon source="folder-plus-outline" size={23} color={theme.colors.primary} />
          </View>
          <View style={styles.createCopy}>
            <Text style={styles.createTitle}>{isRu ? 'Новый проект' : 'New project'}</Text>
            <Text style={styles.description}>
              {isRu ? 'Задай название и постоянные инструкции для Ondrix.' : 'Set a name and persistent instructions for Ondrix.'}
            </Text>
          </View>
          <Icon source="chevron-right" size={21} color={theme.colors.onSurfaceVariant} />
        </Pressable>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{isRu ? 'Твои проекты' : 'Your projects'}</Text>
          <Text style={styles.count}>{projects.length}</Text>
        </View>

        {!isLoaded ? (
          <View style={styles.emptyState}>
            <Icon source="progress-clock" size={26} color={theme.colors.onSurfaceVariant} />
            <Text style={styles.description}>{isRu ? 'Загружаем проекты…' : 'Loading projects…'}</Text>
          </View>
        ) : sortedProjects.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Icon source="folder-open-outline" size={28} color={theme.colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>{isRu ? 'Пока нет проектов' : 'No projects yet'}</Text>
            <Text style={styles.description}>
              {isRu
                ? 'Создай проект, чтобы сохранить его инструкции и быстро возвращаться к работе.'
                : 'Create a project to save its instructions and quickly return to your work.'}
            </Text>
          </View>
        ) : (
          <View style={styles.projectList}>
            {sortedProjects.map(project => (
              <View key={project.id} style={styles.projectCard}>
                <View style={styles.projectTop}>
                  <View style={styles.projectIcon}>
                    <Icon source="folder-outline" size={21} color={theme.colors.primary} />
                  </View>
                  <View style={styles.projectCopy}>
                    <Text numberOfLines={1} style={styles.projectName}>{project.name}</Text>
                    <Text numberOfLines={2} style={styles.description}>
                      {project.instructions || (isRu ? 'Без дополнительных инструкций' : 'No additional instructions')}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => openEditProject(project)}
                    style={styles.smallAction}
                    accessibilityRole="button"
                    accessibilityLabel={isRu ? 'Изменить проект' : 'Edit project'}>
                    <Icon source="pencil-outline" size={18} color={theme.colors.onSurfaceVariant} />
                  </Pressable>
                  <Pressable
                    onPress={() => deleteProject(project)}
                    style={styles.smallAction}
                    accessibilityRole="button"
                    accessibilityLabel={isRu ? 'Удалить проект' : 'Delete project'}>
                    <Icon source="delete-outline" size={18} color={theme.colors.onSurfaceVariant} />
                  </Pressable>
                </View>
                <View style={styles.projectBottom}>
                  <View style={styles.scopeTag}>
                    <Icon source="lock-outline" size={13} color={theme.colors.onSurfaceVariant} />
                    <Text style={styles.scopeText}>
                      {project.memoryScope === 'project'
                        ? (isRu ? 'Только этот проект' : 'This project only')
                        : (isRu ? 'Общий контекст' : 'Shared context')}
                    </Text>
                  </View>
                  <Pressable onPress={() => startProjectChat(project)} style={styles.openButton} accessibilityRole="button">
                    <Text style={styles.openButtonText}>{isRu ? 'Открыть чат' : 'Open chat'}</Text>
                    <Icon source="arrow-up-right" size={16} color={theme.colors.onPrimary} />
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <Modal
        visible={isEditorVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsEditorVisible(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalScrim}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setIsEditorVisible(false)} />
          <View style={styles.editor}>
            <View style={styles.editorHeader}>
              <Text style={styles.editorTitle}>
                {editingId
                  ? (isRu ? 'Настроить проект' : 'Edit project')
                  : (isRu ? 'Создать проект' : 'Create project')}
              </Text>
              <Pressable onPress={() => setIsEditorVisible(false)} style={styles.closeButton}>
                <Icon source="close" size={20} color={theme.colors.onSurfaceVariant} />
              </Pressable>
            </View>
            <Text style={styles.fieldLabel}>{isRu ? 'Название' : 'Name'}</Text>
            <TextInput
              value={draftName}
              onChangeText={setDraftName}
              placeholder={isRu ? 'Например, Мой сайт' : 'For example, My website'}
              placeholderTextColor={theme.colors.onSurfaceVariant}
              style={styles.field}
              maxLength={60}
              returnKeyType="next"
            />
            <Text style={styles.fieldLabel}>{isRu ? 'Инструкции проекта' : 'Project instructions'}</Text>
            <TextInput
              value={draftInstructions}
              onChangeText={setDraftInstructions}
              placeholder={isRu ? 'Цель, требования, стиль работы и важные ограничения…' : 'Goal, requirements, working style and important constraints…'}
              placeholderTextColor={theme.colors.onSurfaceVariant}
              style={[styles.field, styles.instructionsField]}
              multiline
              textAlignVertical="top"
              maxLength={3000}
            />
            <Text style={styles.fieldLabel}>{isRu ? 'Область контекста' : 'Context scope'}</Text>
            <View style={styles.scopeOptions}>
              <Pressable
                onPress={() => setDraftMemoryScope('project')}
                style={[styles.scopeOption, draftMemoryScope === 'project' && styles.scopeOptionActive]}>
                <Text style={[styles.scopeOptionText, draftMemoryScope === 'project' && styles.scopeOptionTextActive]}>
                  {isRu ? 'Только проект' : 'Project only'}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setDraftMemoryScope('all')}
                style={[styles.scopeOption, draftMemoryScope === 'all' && styles.scopeOptionActive]}>
                <Text style={[styles.scopeOptionText, draftMemoryScope === 'all' && styles.scopeOptionTextActive]}>
                  {isRu ? 'Общий' : 'Shared'}
                </Text>
              </Pressable>
            </View>
            <Pressable
              onPress={() => void saveProject()}
              disabled={!draftName.trim() || isSaving}
              style={[styles.saveButton, (!draftName.trim() || isSaving) && styles.saveButtonDisabled]}>
              <Text style={styles.saveButtonText}>
                {isSaving
                  ? (isRu ? 'Сохраняем…' : 'Saving…')
                  : (isRu ? 'Сохранить проект' : 'Save project')}
              </Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
    content: {paddingHorizontal: 18, paddingTop: 22, paddingBottom: 34, gap: 18},
    intro: {gap: 6},
    title: {color: theme.colors.onBackground, fontSize: 27, lineHeight: 34, fontWeight: '700', letterSpacing: -0.7},
    subtitle: {color: theme.colors.onSurfaceVariant, fontSize: 14, lineHeight: 20},
    createCard: {minHeight: 82, padding: 14, borderRadius: 18, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: theme.colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant},
    createIcon: {width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.primaryContainer},
    createCopy: {flex: 1, minWidth: 0, gap: 4},
    createTitle: {color: theme.colors.onSurface, fontSize: 15, fontWeight: '700'},
    description: {color: theme.colors.onSurfaceVariant, fontSize: 12, lineHeight: 17},
    sectionHeader: {flexDirection: 'row', alignItems: 'center', gap: 8},
    sectionTitle: {color: theme.colors.onSurface, fontSize: 16, fontWeight: '700'},
    count: {minWidth: 23, height: 23, textAlign: 'center', textAlignVertical: 'center', color: theme.colors.onSurfaceVariant, backgroundColor: theme.colors.surfaceVariant, borderRadius: 12, overflow: 'hidden', fontSize: 11, fontWeight: '700'},
    emptyState: {alignItems: 'center', justifyContent: 'center', gap: 10, padding: 28, borderRadius: 20, backgroundColor: theme.colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant},
    emptyIcon: {width: 54, height: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.primaryContainer},
    emptyTitle: {color: theme.colors.onSurface, fontSize: 16, fontWeight: '700'},
    projectList: {gap: 10},
    projectCard: {padding: 14, borderRadius: 18, gap: 14, backgroundColor: theme.colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant},
    projectTop: {flexDirection: 'row', alignItems: 'center', gap: 9},
    projectIcon: {width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.primaryContainer},
    projectCopy: {flex: 1, minWidth: 0, gap: 3},
    projectName: {color: theme.colors.onSurface, fontSize: 14, fontWeight: '700'},
    smallAction: {width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: theme.colors.surfaceVariant},
    projectBottom: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8},
    scopeTag: {flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 1},
    scopeText: {color: theme.colors.onSurfaceVariant, fontSize: 11},
    openButton: {minHeight: 36, paddingHorizontal: 12, borderRadius: 18, backgroundColor: theme.colors.primary, flexDirection: 'row', alignItems: 'center', gap: 6},
    openButtonText: {color: theme.colors.onPrimary, fontSize: 12, fontWeight: '700'},
    modalScrim: {flex: 1, justifyContent: 'center', alignItems: 'center', padding: 18, backgroundColor: 'rgba(0,0,0,0.58)'},
    editor: {width: '100%', maxWidth: 520, padding: 18, borderRadius: 22, backgroundColor: theme.colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant, gap: 9},
    editorHeader: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 3},
    editorTitle: {color: theme.colors.onSurface, fontSize: 18, fontWeight: '700'},
    closeButton: {width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 17, backgroundColor: theme.colors.surfaceVariant},
    fieldLabel: {color: theme.colors.onSurface, fontSize: 12, fontWeight: '700', marginTop: 4},
    field: {minHeight: 46, paddingHorizontal: 13, paddingVertical: 11, borderRadius: 13, backgroundColor: theme.colors.background, color: theme.colors.onSurface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant, fontSize: 14},
    instructionsField: {minHeight: 112, maxHeight: 180},
    scopeOptions: {flexDirection: 'row', gap: 8},
    scopeOption: {minHeight: 36, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 18, backgroundColor: theme.colors.surfaceVariant, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant},
    scopeOptionActive: {backgroundColor: theme.colors.primaryContainer, borderColor: theme.colors.primary},
    scopeOptionText: {color: theme.colors.onSurfaceVariant, fontSize: 12, fontWeight: '600'},
    scopeOptionTextActive: {color: theme.colors.primary},
    saveButton: {minHeight: 46, marginTop: 8, borderRadius: 16, backgroundColor: theme.colors.primary, alignItems: 'center', justifyContent: 'center'},
    saveButtonDisabled: {opacity: 0.45},
    saveButtonText: {color: theme.colors.onPrimary, fontSize: 14, fontWeight: '700'},
  });
