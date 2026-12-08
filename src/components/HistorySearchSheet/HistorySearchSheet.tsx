import React, {useEffect, useState} from 'react';
import {ActivityIndicator, FlatList, StyleSheet, TextInput, View} from 'react-native';
import {Text} from 'react-native-paper';
import {MotionModal} from '../ui/primitives/MotionModal';
import {Pressable} from '../ui/primitives/Pressable/Pressable';
import {useTheme} from '../../hooks';
import {chatSessionStore, uiStore} from '../../store';
import type {ChatHistorySearchResult} from '../../store/ChatSessionStore';
import {user} from '../../utils/chat';
import {SearchIcon, XIcon} from '../../assets/icons';

interface HistorySearchSheetProps {
  isVisible: boolean;
  initialQuery?: string;
  onClose: () => void;
  onSelect: (sessionId: string) => void;
}

export const HistorySearchSheet: React.FC<HistorySearchSheetProps> = ({isVisible, initialQuery = '', onClose, onSelect}) => {
  const theme = useTheme();
  const isRu = uiStore.language === 'ru';
  const dateLocale = uiStore.language.replace('_', '-');
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<ChatHistorySearchResult[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isVisible) setQuery(initialQuery);
    else setResults([]);
  }, [isVisible, initialQuery]);

  useEffect(() => {
    let cancelled = false;
    const needle = query.trim();
    if (!isVisible || needle.length < 2) {
      setResults([]);
      setLoading(false);
      return () => { cancelled = true; };
    }
    setLoading(true);
    const timer = setTimeout(() => {
      chatSessionStore.searchAllMessages(needle, 60).then(next => {
        if (!cancelled) { setResults(next); setLoading(false); }
      }).catch(() => {
        if (!cancelled) { setResults([]); setLoading(false); }
      });
    }, 120);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [isVisible, query]);

  const close = () => { setQuery(''); setResults([]); onClose(); };
  const renderResult = ({item}: {item: ChatHistorySearchResult}) => (
    <Pressable
      onPress={() => { close(); onSelect(item.sessionId); }}
      style={[styles.resultCard, {backgroundColor: theme.colors.surfaceContainerLow, borderColor: theme.colors.outlineVariant}]}
      accessibilityRole="button"
      accessibilityLabel={(isRu ? 'Открыть чат: ' : 'Open chat: ') + item.sessionTitle}
      testID={'history-search-result-' + item.id}>
      <View style={styles.resultTopRow}>
        <Text style={[styles.sessionTitle, {color: theme.colors.onSurface}]} numberOfLines={1}>{item.sessionTitle}</Text>
        <Text style={[styles.date, {color: theme.colors.onSurfaceVariant}]}>
          {item.createdAt ? new Date(item.createdAt).toLocaleDateString(dateLocale) : ''}
        </Text>
      </View>
      <Text style={[styles.author, {color: theme.colors.primary}]}>
        {item.authorId === user.id ? (isRu ? 'Вы' : 'You') : 'SoRa'}
      </Text>
      <Text style={[styles.resultText, {color: theme.colors.onSurface}]} numberOfLines={4}>{item.text}</Text>
    </Pressable>
  );

  return (
    <MotionModal visible={isVisible} transparent transition="slide" statusBarTranslucent onRequestClose={close}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel={isRu ? 'Закрыть поиск' : 'Close search'} />
        <View style={[styles.sheet, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant}]}>
          <View style={styles.header}>
            <View style={styles.titleGroup}>
              <Text style={[styles.title, {color: theme.colors.onSurface}]}>{isRu ? 'Поиск по истории' : 'Search chat history'}</Text>
              <Text style={[styles.subtitle, {color: theme.colors.onSurfaceVariant}]}>
                {isRu ? 'Ищет сообщения и ответы SoRa во всех сохранённых чатах' : 'Searches messages and SoRa replies across saved chats'}
              </Text>
            </View>
            <Pressable onPress={close} hitSlop={10} style={[styles.closeButton, {backgroundColor: theme.colors.surfaceContainerHigh}]} accessibilityRole="button" accessibilityLabel={isRu ? 'Закрыть' : 'Close'}>
              <XIcon width={18} height={18} stroke={theme.colors.onSurface} />
            </Pressable>
          </View>
          <View style={[styles.searchField, {backgroundColor: theme.colors.searchBarBackground, borderColor: theme.colors.outlineVariant}]}>
            <SearchIcon width={19} height={19} stroke={theme.colors.onSurfaceVariant} />
            <TextInput value={query} onChangeText={setQuery}
              placeholder={isRu ? 'Слова или фраза из переписки' : 'Words or phrase from a conversation'}
              placeholderTextColor={theme.colors.placeholder} autoCorrect={false} autoCapitalize="none"
              returnKeyType="search" autoFocus style={[styles.input, {color: theme.colors.onSurface}]}
              accessibilityLabel={isRu ? 'Поиск по всей истории' : 'Search all history'} testID="history-search-input" />
            {query.length > 0 && <Pressable onPress={() => setQuery('')} hitSlop={8}><XIcon width={16} height={16} stroke={theme.colors.onSurfaceVariant} /></Pressable>}
          </View>
          <View style={styles.resultsHeader}>
            <Text style={[styles.resultsCount, {color: theme.colors.onSurfaceVariant}]}>
              {query.trim().length < 2 ? (isRu ? 'Введите минимум два символа' : 'Enter at least two characters') : loading ? (isRu ? 'Поиск…' : 'Searching…') : (isRu ? 'Найдено: ' : 'Found: ') + results.length}
            </Text>
          </View>
          {loading && results.length === 0 ? (
            <View style={styles.loading}><ActivityIndicator color={theme.colors.primary} /></View>
          ) : (
            <FlatList data={results} keyExtractor={item => item.id} keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.resultsList}
              ListEmptyComponent={<Text style={[styles.empty, {color: theme.colors.onSurfaceVariant}]}>
                {query.trim().length >= 2 && !loading
                  ? (isRu ? 'Совпадений не найдено. Попробуйте другую фразу.' : 'No matches. Try another phrase.')
                  : (isRu ? 'Результаты появятся здесь.' : 'Results will appear here.')}
              </Text>}
              renderItem={renderResult} />
          )}
        </View>
      </View>
    </MotionModal>
  );
};

const styles = StyleSheet.create({
  overlay: {flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(12, 12, 11, 0.34)'},
  sheet: {maxHeight: '86%', minHeight: 420, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: StyleSheet.hairlineWidth, paddingTop: 18, paddingHorizontal: 18, paddingBottom: 22},
  header: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 16},
  titleGroup: {flex: 1, gap: 4},
  title: {fontSize: 20, lineHeight: 26, fontWeight: '700', letterSpacing: -0.4},
  subtitle: {fontSize: 12, lineHeight: 17},
  closeButton: {width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center'},
  searchField: {minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: 17, borderWidth: StyleSheet.hairlineWidth},
  input: {flex: 1, minWidth: 0, paddingVertical: 10, fontSize: 15},
  resultsHeader: {paddingTop: 14, paddingBottom: 8},
  resultsCount: {fontSize: 12, lineHeight: 16, fontWeight: '600'},
  resultsList: {gap: 9, paddingBottom: 12},
  resultCard: {padding: 14, borderRadius: 17, borderWidth: StyleSheet.hairlineWidth, gap: 6},
  resultTopRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10},
  sessionTitle: {fontSize: 13, lineHeight: 18, fontWeight: '700', flex: 1},
  date: {fontSize: 10, lineHeight: 14},
  author: {fontSize: 11, lineHeight: 15, fontWeight: '700'},
  resultText: {fontSize: 14, lineHeight: 21},
  loading: {minHeight: 100, alignItems: 'center', justifyContent: 'center'},
  empty: {fontSize: 13, lineHeight: 20, textAlign: 'center', paddingHorizontal: 20, paddingVertical: 28},
});
