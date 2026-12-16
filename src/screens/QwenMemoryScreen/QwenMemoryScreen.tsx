import React, {useMemo, useState} from 'react';
import {Alert, Pressable, ScrollView, StyleSheet, TextInput, View} from 'react-native';
import {observer} from 'mobx-react';
import {Icon, Switch, Text} from 'react-native-paper';
import {SafeAreaView} from 'react-native-safe-area-context';

import {useTheme} from '../../hooks';
import {uiStore, userMemoryStore} from '../../store';
import {ROUTES} from '../../utils/navigationConstants';
import {OndrixLogo} from '../../assets/icons';

type ScreenProps = any;

export const QwenMemoryScreen: React.FC<ScreenProps> = observer(({navigation}) => {
  const theme = useTheme();
  const isRu = uiStore.language === 'ru';
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [draft, setDraft] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const facts = [...userMemoryStore.facts].sort((a, b) => b.updatedAt - a.updatedAt);

  const saveFact = () => {
    if (isSaving || !draft.trim()) return;
    setIsSaving(true);
    try {
      userMemoryStore.remember(draft);
      setDraft('');
    } catch (error) {
      Alert.alert(
        isRu ? 'Не удалось сохранить' : 'Could not save memory',
        error instanceof Error ? error.message : (isRu ? 'Проверь текст и попробуй ещё раз.' : 'Check the text and try again.'),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const forgetFact = (id: string, value: string) => {
    Alert.alert(
      isRu ? 'Удалить сохранённый факт?' : 'Forget this memory?',
      value,
      [
        {text: isRu ? 'Отмена' : 'Cancel', style: 'cancel'},
        {
          text: isRu ? 'Удалить' : 'Forget',
          style: 'destructive',
          onPress: () => {
            try {
              userMemoryStore.forget(id);
            } catch (error) {
              Alert.alert(isRu ? 'Не удалось удалить' : 'Could not forget', error instanceof Error ? error.message : '');
            }
          },
        },
      ],
    );
  };

  const clearAll = () => {
    Alert.alert(
      isRu ? 'Очистить всю память?' : 'Clear all memories?',
      isRu ? 'Все сохранённые факты будут удалены с этого устройства.' : 'All saved facts will be removed from this device.',
      [
        {text: isRu ? 'Отмена' : 'Cancel', style: 'cancel'},
        {text: isRu ? 'Очистить' : 'Clear', style: 'destructive', onPress: () => userMemoryStore.clear()},
      ],
    );
  };

  const back = () => navigation?.canGoBack?.() ? navigation.goBack() : navigation.navigate(ROUTES.SETTINGS);

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable onPress={back} style={styles.backButton} accessibilityRole="button" accessibilityLabel={isRu ? 'Назад' : 'Back'}>
          <Icon source="chevron-left" size={25} color={theme.colors.onSurface} />
        </Pressable>
        <OndrixLogo width={34} height={34} accessibilityLabel="Ondrix" accessibilityRole="image" />
        <View style={styles.brandCopy}>
          <Text style={styles.brandName}>Ondrix</Text>
          <Text style={styles.topBarCaption}>{isRu ? 'Персонализация' : 'Personalization'}</Text>
        </View>
        <View style={styles.topBarIcon}><Icon source="brain" size={19} color={theme.colors.primary} /></View>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.intro}>
          <Text accessibilityRole="header" style={styles.title}>{isRu ? 'Память Ondrix' : 'Ondrix memory'}</Text>
          <Text style={styles.subtitle}>
            {isRu
              ? 'Сохраняй только те факты, которые хочешь использовать в будущих диалогах. Управляй каждым фактом отдельно.'
              : 'Save only the facts you want to use in future conversations. Manage every saved item individually.'}
          </Text>
        </View>

        <View style={styles.toggleCard}>
          <View style={styles.toggleIcon}><Icon source="brain" size={22} color={theme.colors.primary} /></View>
          <View style={styles.toggleCopy}>
            <Text style={styles.cardTitle}>{isRu ? 'Память между чатами' : 'Memory across chats'}</Text>
            <Text style={styles.cardDescription}>
              {userMemoryStore.enabled
                ? (isRu ? 'Сохранённые факты могут использоваться как контекст ответа.' : 'Saved facts may be used as answer context.')
                : (isRu ? 'Память выключена. Факты сохранены, но не используются.' : 'Memory is off. Facts are retained but not used.')}
            </Text>
          </View>
          <Switch value={userMemoryStore.enabled} onValueChange={value => userMemoryStore.setEnabled(value)} accessibilityLabel={isRu ? 'Память между чатами' : 'Memory across chats'} />
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{isRu ? 'Добавить факт' : 'Add a memory'}</Text>
          <Text style={styles.limit}>{isRu ? 'До 240 символов' : 'Up to 240 characters'}</Text>
        </View>
        <View style={styles.editorCard}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            editable={userMemoryStore.enabled}
            placeholder={isRu ? 'Например: предпочитаю короткие ответы с примерами…' : 'For example: I prefer concise answers with examples…'}
            placeholderTextColor={theme.colors.onSurfaceVariant}
            style={styles.input}
            multiline
            maxLength={240}
            textAlignVertical="top"
            accessibilityLabel={isRu ? 'Новый факт для памяти' : 'New memory fact'}
          />
          <View style={styles.editorFooter}>
            <Text style={styles.charCount}>{draft.length}/240</Text>
            <Pressable onPress={saveFact} disabled={!userMemoryStore.enabled || !draft.trim() || isSaving} style={[styles.addButton, (!userMemoryStore.enabled || !draft.trim() || isSaving) && styles.disabledButton]}>
              <Icon source="plus" size={17} color={theme.colors.onPrimary} />
              <Text style={styles.addButtonText}>{isRu ? 'Сохранить' : 'Save fact'}</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{isRu ? 'Сохранённые факты' : 'Saved memories'}</Text>
          <Text style={styles.count}>{facts.length}</Text>
        </View>

        {!userMemoryStore.hydrated ? (
          <View style={styles.emptyState}><Text style={styles.cardDescription}>{isRu ? 'Загружаем память…' : 'Loading memories…'}</Text></View>
        ) : facts.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}><Icon source="bookmark-outline" size={27} color={theme.colors.primary} /></View>
            <Text style={styles.emptyTitle}>{isRu ? 'Пока ничего не сохранено' : 'Nothing saved yet'}</Text>
            <Text style={styles.cardDescription}>
              {isRu ? 'Добавь факт выше или попроси Ondrix запомнить его в чате.' : 'Add a fact above or ask Ondrix to remember it in chat.'}
            </Text>
          </View>
        ) : (
          <View style={styles.factList}>
            {facts.map(fact => (
              <View key={fact.id} style={styles.factCard}>
                <View style={styles.factIcon}><Icon source="lightbulb-outline" size={18} color={theme.colors.primary} /></View>
                <Text style={styles.factText}>{fact.text}</Text>
                <Pressable onPress={() => forgetFact(fact.id, fact.text)} style={styles.deleteButton} accessibilityRole="button" accessibilityLabel={isRu ? 'Забыть факт' : 'Forget memory'}>
                  <Icon source="close" size={17} color={theme.colors.onSurfaceVariant} />
                </Pressable>
              </View>
            ))}
          </View>
        )}

        <View style={styles.privacyNote}>
          <Icon source="shield-lock-outline" size={18} color={theme.colors.primary} />
          <Text style={styles.privacyText}>
            {isRu
              ? 'Память хранится на этом устройстве. Пароли, контакты, медицинские и другие чувствительные сведения фильтруются и не сохраняются.'
              : 'Memory is stored on this device. Passwords, contact details, medical and other sensitive information are filtered out.'}
          </Text>
        </View>

        {facts.length > 0 && (
          <Pressable onPress={clearAll} style={styles.clearAllButton} accessibilityRole="button">
            <Icon source="delete-outline" size={17} color={theme.colors.error} />
            <Text style={styles.clearAllText}>{isRu ? 'Очистить всю память' : 'Clear all memories'}</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
});

const createStyles = (theme: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    root: {flex: 1, backgroundColor: theme.colors.background},
    topBar: {minHeight: 58, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.colors.outlineVariant},
    backButton: {width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: theme.colors.surfaceVariant},
    brandMark: {width: 32, height: 32, borderRadius: 9},
    brandCopy: {flex: 1, minWidth: 0, gap: 1},
    brandName: {color: theme.colors.onSurface, fontSize: 15, fontWeight: '700'},
    topBarCaption: {color: theme.colors.onSurfaceVariant, fontSize: 11},
    topBarIcon: {width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: theme.colors.primaryContainer},
    content: {paddingHorizontal: 18, paddingTop: 22, paddingBottom: 30, gap: 15},
    intro: {gap: 6},
    title: {color: theme.colors.onBackground, fontSize: 27, lineHeight: 34, fontWeight: '700', letterSpacing: -0.7},
    subtitle: {color: theme.colors.onSurfaceVariant, fontSize: 13, lineHeight: 19},
    toggleCard: {minHeight: 82, flexDirection: 'row', alignItems: 'center', gap: 11, padding: 13, borderRadius: 18, backgroundColor: theme.colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant},
    toggleIcon: {width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: theme.colors.primaryContainer},
    toggleCopy: {flex: 1, minWidth: 0, gap: 4},
    cardTitle: {color: theme.colors.onSurface, fontSize: 14, fontWeight: '700'},
    cardDescription: {color: theme.colors.onSurfaceVariant, fontSize: 11, lineHeight: 16},
    sectionHeader: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 9},
    sectionTitle: {color: theme.colors.onSurface, fontSize: 15, fontWeight: '700'},
    limit: {color: theme.colors.onSurfaceVariant, fontSize: 10},
    editorCard: {padding: 12, borderRadius: 17, backgroundColor: theme.colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant, gap: 8},
    input: {minHeight: 72, maxHeight: 140, padding: 11, borderRadius: 12, backgroundColor: theme.colors.background, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant, color: theme.colors.onSurface, fontSize: 13, lineHeight: 19},
    editorFooter: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
    charCount: {color: theme.colors.onSurfaceVariant, fontSize: 10},
    addButton: {minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 13, borderRadius: 18, backgroundColor: theme.colors.primary},
    addButtonText: {color: theme.colors.onPrimary, fontSize: 11, fontWeight: '700'},
    disabledButton: {opacity: 0.4},
    count: {minWidth: 24, height: 24, textAlign: 'center', textAlignVertical: 'center', borderRadius: 12, overflow: 'hidden', backgroundColor: theme.colors.surfaceVariant, color: theme.colors.onSurfaceVariant, fontSize: 11, fontWeight: '700'},
    emptyState: {alignItems: 'center', justifyContent: 'center', gap: 9, padding: 26, borderRadius: 18, backgroundColor: theme.colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant},
    emptyIcon: {width: 52, height: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 17, backgroundColor: theme.colors.primaryContainer},
    emptyTitle: {color: theme.colors.onSurface, fontSize: 14, fontWeight: '700'},
    factList: {gap: 8},
    factCard: {minHeight: 58, flexDirection: 'row', alignItems: 'flex-start', gap: 9, padding: 11, borderRadius: 15, backgroundColor: theme.colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant},
    factIcon: {width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: theme.colors.primaryContainer},
    factText: {flex: 1, color: theme.colors.onSurface, fontSize: 12, lineHeight: 18, paddingTop: 5},
    deleteButton: {width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: theme.colors.surfaceVariant},
    privacyNote: {flexDirection: 'row', alignItems: 'flex-start', gap: 9, padding: 12, borderRadius: 15, backgroundColor: theme.colors.primaryContainer},
    privacyText: {flex: 1, color: theme.colors.onSurface, fontSize: 11, lineHeight: 17},
    clearAllButton: {minHeight: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7},
    clearAllText: {color: theme.colors.error, fontSize: 12, fontWeight: '700'},
  });
