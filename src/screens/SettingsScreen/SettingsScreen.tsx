import React, {useMemo} from 'react';
import {Alert, ScrollView, StyleSheet, View} from 'react-native';
import {observer} from 'mobx-react';
import {useNavigation} from '@react-navigation/native';
import {Button, Divider, Switch, Text} from 'react-native-paper';
import {SafeAreaView} from 'react-native-safe-area-context';

import {LanguageSelector} from '../../components';
import {useTheme} from '../../hooks';
import {
  asrStore,
  chatSessionStore,
  ttsStore,
  uiStore,
  searchProviderStore,
  userMemoryStore,
} from '../../store';
import {ROUTES} from '../../utils/navigationConstants';

export const SettingsScreen: React.FC = observer(() => {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const isRu = uiStore.language === 'ru';

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {flex: 1, backgroundColor: theme.colors.background},
        content: {
          paddingHorizontal: 22,
          paddingTop: 24,
          paddingBottom: 48,
          gap: 20,
        },
        header: {gap: 6, paddingBottom: 2},
        heading: {
          color: theme.colors.onBackground,
          fontSize: 32,
          lineHeight: 38,
          fontWeight: '700',
          letterSpacing: -1,
        },
        intro: {
          color: theme.colors.onSurfaceVariant,
          fontSize: 14,
          lineHeight: 20,
          maxWidth: 420,
        },
        section: {gap: 9},
        sectionTitle: {
          color: theme.colors.onSurfaceVariant,
          fontSize: 12,
          lineHeight: 16,
          fontWeight: '700',
          letterSpacing: 0.8,
          marginLeft: 3,
          textTransform: 'uppercase',
        },
        group: {
          borderRadius: 22,
          paddingHorizontal: 18,
          backgroundColor: theme.dark ? '#20201E' : '#F6F2EA',
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: theme.colors.outlineVariant,
          overflow: 'hidden',
        },
        row: {
          minHeight: 62,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
          paddingVertical: 11,
        },
        rowCopy: {flex: 1, gap: 3, minWidth: 0},
        rowTitle: {
          color: theme.colors.onSurface,
          fontSize: 15,
          lineHeight: 20,
          fontWeight: '600',
        },
        rowDescription: {
          color: theme.colors.onSurfaceVariant,
          fontSize: 12,
          lineHeight: 17,
        },
        divider: {backgroundColor: theme.colors.outlineVariant},
        value: {
          color: theme.colors.onSurfaceVariant,
          fontSize: 15,
          fontWeight: '700',
          minWidth: 22,
          textAlign: 'right',
        },
        action: {
          alignSelf: 'flex-start',
          marginTop: 3,
          marginBottom: 8,
          borderRadius: 12,
        },
        footer: {
          color: theme.colors.onSurfaceVariant,
          textAlign: 'center',
          fontSize: 12,
          lineHeight: 18,
          paddingHorizontal: 12,
          marginTop: -4,
        },
      }),
    [theme],
  );

  const clearMemory = () => {
    Alert.alert(
      isRu ? 'Очистить память?' : 'Clear memory?',
      isRu
        ? 'Все сохранённые факты будут удалены с этого устройства. История чатов останется.'
        : 'All saved facts will be removed from this device. Chat history will remain.',
      [
        {text: isRu ? 'Отмена' : 'Cancel', style: 'cancel'},
        {
          text: isRu ? 'Очистить' : 'Clear',
          style: 'destructive',
          onPress: () => userMemoryStore.clear(),
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.root} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={styles.heading}>
            {isRu ? 'Настройки' : 'Settings'}
          </Text>
          <Text style={styles.intro}>
            {isRu
              ? 'Настрой приложение так, как удобно тебе.'
              : 'Make the app feel right for you.'}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{isRu ? 'Внешний вид' : 'Appearance'}</Text>
          <View style={styles.group}>
            <View style={styles.row}>
              <View style={styles.rowCopy}>
                <Text style={styles.rowTitle}>{isRu ? 'Тёмная тема' : 'Dark theme'}</Text>
                <Text style={styles.rowDescription}>
                  {isRu ? 'Комфортное оформление с тёмным фоном.' : 'A comfortable dark appearance.'}
                </Text>
              </View>
              <Switch
                testID="sora-dark-mode"
                value={uiStore.colorScheme === 'dark'}
                onValueChange={value => uiStore.setColorScheme(value ? 'dark' : 'light')}
              />
            </View>
            <Divider style={styles.divider} />
            <View style={styles.row}>
              <View style={styles.rowCopy}>
                <Text style={styles.rowTitle}>{isRu ? 'Язык приложения' : 'App language'}</Text>
              </View>
              <LanguageSelector />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{isRu ? 'Голос и диктовка' : 'Voice'}</Text>
          <View style={styles.group}>
            <View style={styles.row}>
              <View style={styles.rowCopy}>
                <Text style={styles.rowTitle}>{isRu ? 'Озвучивание ответов' : 'Read replies aloud'}</Text>
                <Text style={styles.rowDescription}>
                  {isRu ? 'Озвучивать ответы голосом.' : 'Speak assistant replies aloud.'}
                </Text>
              </View>
              <Switch
                testID="sora-tts-enabled"
                value={ttsStore.userTTSOverride ?? ttsStore.deviceMeetsMemory}
                onValueChange={value => ttsStore.setUserTTSOverride(value)}
              />
            </View>
            <Divider style={styles.divider} />
            <View style={styles.row}>
              <View style={styles.rowCopy}>
                <Text style={styles.rowTitle}>{isRu ? 'Голосовой ввод' : 'Voice input'}</Text>
                <Text style={styles.rowDescription}>
                  {isRu ? 'Преобразовывать речь в текст перед отправкой.' : 'Turn speech into text before sending.'}
                </Text>
              </View>
              <Switch
                testID="sora-asr-enabled"
                value={asrStore.userASROverride ?? asrStore.deviceSupported}
                onValueChange={value => asrStore.setUserASROverride(value)}
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{isRu ? 'История и память' : 'History and memory'}</Text>
          <View style={styles.group}>
            <View style={styles.row}>
              <View style={styles.rowCopy}>
                <Text style={styles.rowTitle}>{isRu ? 'Сохранённые диалоги' : 'Saved conversations'}</Text>
                <Text style={styles.rowDescription}>
                  {isRu
                    ? 'История остаётся в приложении на этом устройстве.'
                    : 'Your chat history stays in the app on this device.'}
                </Text>
              </View>
              <Text style={styles.value}>{chatSessionStore.sessions.length}</Text>
            </View>
            <Divider style={styles.divider} />
            <View style={styles.row}>
              <View style={styles.rowCopy}>
                <Text style={styles.rowTitle}>{isRu ? 'Помнить между чатами' : 'Remember across chats'}</Text>
                <Text style={styles.rowDescription}>
                  {isRu
                    ? 'Сохранять факты, которые ты попросишь запомнить. Они хранятся на устройстве и используются как контекст ответов.'
                    : 'Save facts you ask SoRa to remember. They stay on this device and can be used as reply context.'}
                </Text>
              </View>
              <Switch
                testID="sora-memory-enabled"
                value={userMemoryStore.enabled}
                onValueChange={value => userMemoryStore.setEnabled(value)}
              />
            </View>
            <Divider style={styles.divider} />
            <View style={styles.row}>
              <View style={styles.rowCopy}>
                <Text style={styles.rowTitle}>{isRu ? 'Сохранено фактов' : 'Saved facts'}</Text>
                <Text style={styles.rowDescription}>
                  {isRu
                    ? 'Пароли и чувствительные данные не сохраняются.'
                    : 'Passwords and sensitive details are not saved.'}
                </Text>
              </View>
              <Text style={styles.value}>{userMemoryStore.facts.length}</Text>
            </View>
            <Button
              mode="text"
              disabled={userMemoryStore.facts.length === 0}
              onPress={clearMemory}
              textColor={theme.colors.error}
              contentStyle={{justifyContent: 'flex-start'}}
              style={styles.action}
              testID="sora-memory-clear">
              {isRu ? 'Очистить память' : 'Clear memory'}
            </Button>
          </View>
          <Text style={styles.rowDescription}>
            {isRu
              ? 'Для ответа сервис получает только необходимый контекст текущего диалога. Полная история остаётся на устройстве.'
              : 'Only the context needed to answer is sent for processing. The full conversation history stays on this device.'}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{isRu ? 'Поиск в интернете' : 'Internet search'}</Text>
          <View style={styles.group}>
            <View style={styles.row}>
              <View style={styles.rowCopy}>
                <Text style={styles.rowTitle}>{isRu ? 'Актуальная информация' : 'Current information'}</Text>
                <Text style={styles.rowDescription}>
                  {isRu
                    ? 'Разрешить поиск свежей информации по запросу. Переписка целиком не отправляется.'
                    : 'Allow searches for current information. Your full conversation is not sent.'}
                </Text>
              </View>
              <Switch
                testID="sora-web-search-enabled"
                value={searchProviderStore.canSearch}
                onValueChange={value => {
                  if (value) {
                    searchProviderStore.activateFreeSearch();
                  } else {
                    searchProviderStore.setConsent(false);
                  }
                }}
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{isRu ? 'О приложении' : 'About'}</Text>
          <View style={styles.group}>
            <View style={styles.row}>
              <View style={styles.rowCopy}>
                <Text style={styles.rowTitle}>SoRa</Text>
                <Text style={styles.rowDescription}>
                  {isRu ? 'Информация о приложении и версия.' : 'App information and version.'}
                </Text>
              </View>
              <Button
                mode="text"
                compact
                onPress={() => navigation.navigate(ROUTES.APP_INFO)}
                textColor={theme.colors.primary}>
                {isRu ? 'Открыть' : 'Open'}
              </Button>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{isRu ? 'Дополнительно' : 'More'}</Text>
          <View style={styles.group}>
            <View style={styles.row}>
              <View style={styles.rowCopy}>
                <Text style={styles.rowTitle}>{isRu ? 'Производительность' : 'Performance'}</Text>
                <Text style={styles.rowDescription}>
                  {isRu
                    ? 'Проверить скорость и возможности устройства.'
                    : 'Check device speed and capabilities.'}
                </Text>
              </View>
              <Button
                mode="text"
                compact
                onPress={() => navigation.navigate(ROUTES.BENCHMARK)}
                textColor={theme.colors.primary}
                testID="sora-benchmark-open">
                {isRu ? 'Открыть' : 'Open'}
              </Button>
            </View>
          </View>
        </View>

        <Text style={styles.footer}>
          {isRu ? 'SoRa · Твои настройки остаются под твоим контролем.' : 'SoRa · Your preferences stay under your control.'}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
});
