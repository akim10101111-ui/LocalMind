import React, {useState} from 'react';
import {observer} from 'mobx-react';
import {
  FlatList,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import {Text} from 'react-native-paper';
import {MotionModal} from '../ui/primitives/MotionModal';
import {Pressable} from '../ui/primitives/Pressable/Pressable';

import {useTheme} from '../../hooks';
import {uiStore} from '../../store';
import {derivedText, user} from '../../utils/chat';
import {XIcon, SearchIcon} from '../../assets/icons';

interface ChatSearchSheetProps {
  messages: import('../../utils/types').MessageType.Any[];
  isVisible: boolean;
  onClose: () => void;
}

type SearchResult = {
  id: string;
  text: string;
  isUser: boolean;
};

export const ChatSearchSheet: React.FC<ChatSearchSheetProps> = observer(({
  messages,
  isVisible,
  onClose,
}) => {
  const theme = useTheme();
  const isRu = uiStore.language === 'ru';
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const needle = query.trim().toLocaleLowerCase();
  const results: SearchResult[] = [];
  if (needle) {
    // Stop as soon as the visible result cap is reached. Mapping every
    // message and then filtering it allocated work for rows the UI discards.
    for (const message of messages) {
      const text = derivedText(message);
      if (text.toLocaleLowerCase().includes(needle)) {
        results.push({
          id: message.id,
          text,
          isUser: message.author.id === user.id,
        });
        if (results.length >= 100) {
          break;
        }
      }
    }
  }

  const close = () => {
    setQuery('');
    setExpandedId(null);
    onClose();
  };

  return (
    <MotionModal
      visible={isVisible}
      transparent
      transition="slide"
      statusBarTranslucent
      onRequestClose={close}>
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={close}
          accessibilityLabel={isRu ? 'Закрыть поиск' : 'Close search'}
        />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.outlineVariant,
            },
          ]}>
          <View style={styles.header}>
            <View style={styles.titleGroup}>
              <Text style={[styles.title, {color: theme.colors.onSurface}]}>
                {isRu ? 'Найти в чате' : 'Find in chat'}
              </Text>
              <Text style={[styles.subtitle, {color: theme.colors.onSurfaceVariant}]}>
                {isRu ? 'Поиск по сообщениям текущего диалога' : 'Search messages in this conversation'}
              </Text>
            </View>
            <Pressable
              onPress={close}
              hitSlop={10}
              style={[styles.closeButton, {backgroundColor: theme.colors.surfaceContainerHigh}]}
              accessibilityRole="button"
              accessibilityLabel={isRu ? 'Закрыть' : 'Close'}>
              <XIcon width={18} height={18} stroke={theme.colors.onSurface} />
            </Pressable>
          </View>

          <View
            style={[
              styles.searchField,
              {
                backgroundColor: theme.colors.searchBarBackground,
                borderColor: theme.colors.outlineVariant,
              },
            ]}>
            <SearchIcon width={20} height={20} stroke={theme.colors.onSurfaceVariant} />
            <TextInput
              value={query}
              onChangeText={value => {
                setQuery(value);
                setExpandedId(null);
              }}
              placeholder={isRu ? 'Поиск по сообщениям' : 'Search messages'}
              placeholderTextColor={theme.colors.placeholder}
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="search"
              autoFocus
              style={[styles.input, {color: theme.colors.onSurface}]}
              accessibilityLabel={isRu ? 'Поиск по сообщениям' : 'Search messages'}
              testID="chat-search-input"
            />
            {query.length > 0 && (
              <Pressable onPress={() => setQuery('')} hitSlop={8}>
                <XIcon width={16} height={16} stroke={theme.colors.onSurfaceVariant} />
              </Pressable>
            )}
          </View>

          <View style={styles.resultsHeader}>
            <Text style={[styles.resultsCount, {color: theme.colors.onSurfaceVariant}]}>
              {query.trim()
                ? isRu
                  ? `Найдено: ${results.length}`
                  : `Found: ${results.length}`
                : isRu
                  ? 'Результаты появятся здесь'
                  : 'Results will appear here'}
            </Text>
          </View>

          <FlatList
            data={results}
            keyExtractor={item => item.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.resultsList}
            ListEmptyComponent={
              <Text style={[styles.empty, {color: theme.colors.onSurfaceVariant}]}>
                {query.trim()
                  ? isRu
                    ? 'Совпадений не найдено. Попробуйте другое слово.'
                    : 'No matches. Try another word.'
                  : messages.length === 0
                    ? isRu
                      ? 'В этом чате пока нет сообщений.'
                      : 'There are no messages in this chat yet.'
                    : isRu
                      ? 'Введите слово или фразу, чтобы найти сообщение.'
                      : 'Type a word or phrase to find a message.'}
              </Text>
            }
            renderItem={({item}) => {
              const expanded = expandedId === item.id;
              return (
                <Pressable
                  onPress={() => setExpandedId(expanded ? null : item.id)}
                  style={[
                    styles.resultCard,
                    {
                      backgroundColor: theme.colors.surfaceContainerLow,
                      borderColor: theme.colors.outlineVariant,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{expanded}}
                  testID={`chat-search-result-${item.id}`}>
                  <Text style={[styles.resultAuthor, {color: theme.colors.primary}]}>
                    {item.isUser
                      ? isRu ? 'Вы' : 'You'
                      : 'SoRa'}
                  </Text>
                  <Text
                    style={[styles.resultText, {color: theme.colors.onSurface}]}
                    numberOfLines={expanded ? undefined : 3}>
                    {item.text}
                  </Text>
                  <Text style={[styles.expandHint, {color: theme.colors.onSurfaceVariant}]}>
                    {expanded
                      ? isRu ? 'Свернуть' : 'Show less'
                      : isRu ? 'Показать сообщение' : 'Show message'}
                  </Text>
                </Pressable>
              );
            }}
          />
        </View>
      </View>
    </MotionModal>
  );
});

const styles = StyleSheet.create({
  overlay: {flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(12, 12, 11, 0.34)'},
  sheet: {maxHeight: '82%', minHeight: 420, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: StyleSheet.hairlineWidth, paddingTop: 18, paddingHorizontal: 18, paddingBottom: 22},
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
  resultAuthor: {fontSize: 11, lineHeight: 15, fontWeight: '700'},
  resultText: {fontSize: 14, lineHeight: 21},
  expandHint: {fontSize: 11, lineHeight: 15, fontWeight: '600', alignSelf: 'flex-end'},
  empty: {fontSize: 13, lineHeight: 20, textAlign: 'center', paddingHorizontal: 20, paddingVertical: 28},
});
