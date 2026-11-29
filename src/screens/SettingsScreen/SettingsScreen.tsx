import React, {useMemo} from 'react';
import {Alert, ScrollView, StyleSheet, View} from 'react-native';
import {observer} from 'mobx-react';
import {useNavigation} from '@react-navigation/native';
import {Button, Card, Divider, Switch, Text} from 'react-native-paper';
import {SafeAreaView} from 'react-native-safe-area-context';

import {LanguageSelector} from '../../components';
import {SoRaLogo} from '../../assets/icons';
import {useTheme} from '../../hooks';
import {
  asrStore,
  chatSessionStore,
  serverStore,
  ttsStore,
  uiStore,
  searchProviderStore,
  userMemoryStore,
} from '../../store';
import {ROUTES} from '../../utils/navigationConstants';
import {SORA_API_BASE_URL} from '../../config';

const SORA_MODEL_ID = 'glm-4-plus';

export const SettingsScreen: React.FC = observer(() => {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const isRu = uiStore.language === 'ru';
  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {flex: 1, backgroundColor: theme.colors.background},
        content: {paddingHorizontal: 14, paddingTop: 10, paddingBottom: 28, gap: 8},
        brandHeader: {flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8, paddingHorizontal: 6},
        brandMark: {width: 42, height: 42, borderRadius: 14, overflow: 'hidden', backgroundColor: '#08090B'},
        brandCopy: {flex: 1, gap: 2},
        heading: {color: theme.colors.onBackground, marginBottom: 0, fontWeight: '600'},
        card: {
          borderRadius: 16,
          backgroundColor: theme.dark ? '#1F1F1D' : '#F5F3EF',
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: theme.colors.outlineVariant,
        },
        cardTitle: {color: theme.colors.onSurface, fontWeight: '700'},
        description: {color: theme.colors.onSurfaceVariant, marginTop: 4},
        row: {
          minHeight: 52,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          paddingVertical: 6,
        },
        rowCopy: {flex: 1, gap: 3},
        rowTitle: {color: theme.colors.onSurface},
        rowDescription: {color: theme.colors.onSurfaceVariant},
        divider: {backgroundColor: theme.colors.outlineVariant},
        status: {
          color: theme.colors.primary,
          fontWeight: '700',
          marginTop: 8,
        },
        button: {marginTop: 10, borderRadius: 12},
        value: {color: theme.colors.onSurface, fontWeight: '600'},
        footer: {color: theme.colors.onSurfaceVariant, textAlign: 'center', marginTop: 4},
      }),
    [theme],
  );

  const server = serverStore.servers.find(
    item => item.url.replace(/\/+$/, '') === SORA_API_BASE_URL,
  );
  const remoteModels = server
    ? serverStore.serverModels.get(server.id) ?? []
    : [];
  const isConnected = remoteModels.some(model => model.id === SORA_MODEL_ID);
  const statusText = serverStore.isLoading
    ? isRu ? 'Проверяем соединение…' : 'Checking connection…'
    : isConnected
      ? isRu ? 'Подключено' : 'Connected'
      : isRu ? 'Нет соединения' : 'Not connected';

  const checkConnection = async () => {
    if (server) {
      await serverStore.fetchModelsForServer(server.id);
      return;
    }
    await serverStore.fetchAllRemoteModels();
  };

  return (
    <SafeAreaView style={styles.root} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.brandHeader}>
          <View style={styles.brandMark}>
            <SoRaLogo width={54} height={54} accessibilityLabel="SoRa" accessibilityRole="image" />
          </View>
          <View style={styles.brandCopy}>
          <Text variant="headlineMedium" style={styles.heading}>
            {isRu ? 'Настройки SoRa' : 'SoRa settings'}
          </Text>
          <Text variant="bodyMedium" style={styles.description}>
            {isRu
              ? 'Настраивайте внешний вид, голос и работу SoRa.'
              : 'Personalize the appearance, voice and behaviour of SoRa.'}
          </Text>
          </View>
        </View>

        <Card style={styles.card} mode="contained">
          <Card.Title
            title={isRu ? 'Подключение SoRa' : 'SoRa connection'}
            titleStyle={styles.cardTitle}
          />
          <Card.Content>
            <Text variant="bodyMedium" style={styles.rowDescription}>
              {isRu
                ? 'SoRa готова к работе. Дополнительная настройка подключения не требуется.'
                : 'SoRa is ready to use. No connection setup is required.'}
            </Text>
            <Text variant="labelLarge" style={styles.status}>
              {statusText}
            </Text>
            <Button
              mode="contained"
              onPress={checkConnection}
              loading={serverStore.isLoading}
              disabled={serverStore.isLoading}
              style={styles.button}
              buttonColor={theme.colors.primary}
              textColor={theme.colors.onPrimary}
              testID="sora-check-connection">
              {isRu ? 'Проверить' : 'Check now'}
            </Button>
          </Card.Content>
        </Card>

        <Card style={styles.card} mode="contained">
          <Card.Title
            title={isRu ? 'Внешний вид' : 'Appearance'}
            titleStyle={styles.cardTitle}
          />
          <Card.Content>
            <View style={styles.row}>
              <View style={styles.rowCopy}>
                <Text variant="titleMedium" style={styles.rowTitle}>
                  {isRu ? 'Тёмная тема' : 'Dark theme'}
                </Text>
                <Text variant="bodySmall" style={styles.rowDescription}>
                  {isRu ? 'Чёрный фон и фирменный оранжевый акцент.' : 'Dark surfaces with the SoRa orange accent.'}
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
                <Text variant="titleMedium" style={styles.rowTitle}>
                  {isRu ? 'Язык приложения' : 'App language'}
                </Text>
              </View>
              <LanguageSelector />
            </View>
          </Card.Content>
        </Card>

        <Card style={styles.card} mode="contained">
          <Card.Title
            title={isRu ? 'Голос и диктовка' : 'Voice and dictation'}
            titleStyle={styles.cardTitle}
          />
          <Card.Content>
            <View style={styles.row}>
              <View style={styles.rowCopy}>
                <Text variant="titleMedium" style={styles.rowTitle}>
                  {isRu ? 'Озвучивание ответов' : 'Read replies aloud'}
                </Text>
                <Text variant="bodySmall" style={styles.rowDescription}>
                  {isRu ? 'Разрешить SoRa озвучивать ответы.' : 'Allow SoRa to speak its replies.'}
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
                <Text variant="titleMedium" style={styles.rowTitle}>
                  {isRu ? 'Голосовой ввод' : 'Voice input'}
                </Text>
                <Text variant="bodySmall" style={styles.rowDescription}>
                  {isRu ? 'Преобразовывать речь в текст перед отправкой.' : 'Transcribe speech to text before sending.'}
                </Text>
              </View>
              <Switch
                testID="sora-asr-enabled"
                value={asrStore.userASROverride ?? asrStore.deviceSupported}
                onValueChange={value => asrStore.setUserASROverride(value)}
              />
            </View>
          </Card.Content>
        </Card>

        <Card style={styles.card} mode="contained">
          <Card.Title
            title={isRu ? 'История и память' : 'History and memory'}
            titleStyle={styles.cardTitle}
          />
          <Card.Content>
            <View style={styles.row}>
              <View style={styles.rowCopy}>
                <Text variant="titleMedium" style={styles.rowTitle}>
                  {isRu ? 'Сохранённые диалоги' : 'Saved conversations'}
                </Text>
                <Text variant="bodySmall" style={styles.rowDescription}>
                  {isRu
                    ? 'История хранится в базе SoRa на этом устройстве. После перезапуска приложения диалоги остаются доступны.'
                    : "Chat history is stored in SoRa's on-device database and remains available after app restarts."}
                </Text>
              </View>
              <Text variant="titleMedium" style={styles.value}>
                {chatSessionStore.sessions.length}
              </Text>
            </View>
            <Divider style={styles.divider} />
            <Text variant="bodySmall" style={styles.rowDescription}>
              {isRu
                ? 'Для ответа часть сообщений текущего диалога передаётся облачному сервису SoRa. Полная история диалогов хранится в приложении на устройстве.'
                : 'To generate a reply, part of the current conversation is sent to the SoRa cloud service. The full chat history remains in the app database on this device.'}
            </Text>
          </Card.Content>
        </Card>

        <Card style={styles.card} mode="contained">
          <Card.Title
            title={isRu ? 'Долговременная память' : 'Long-term memory'}
            titleStyle={styles.cardTitle}
          />
          <Card.Content>
            <View style={styles.row}>
              <View style={styles.rowCopy}>
                <Text variant="titleMedium" style={styles.rowTitle}>
                  {isRu ? 'Помнить между чатами' : 'Remember across chats'}
                </Text>
                <Text variant="bodySmall" style={styles.rowDescription}>
                  {isRu
                    ? 'SoRa сохраняет только факты, которые ты прямо попросишь запомнить. Они хранятся на устройстве, а при включённой памяти передаются облачной SoRa как контекст для ответа.'
                    : 'SoRa saves only facts you explicitly ask it to remember. They are stored on this device and, when memory is enabled, sent to the SoRa cloud service as context for replies.'}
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
                <Text variant="titleMedium" style={styles.rowTitle}>
                  {isRu ? 'Сохранено фактов' : 'Saved facts'}
                </Text>
                <Text variant="bodySmall" style={styles.rowDescription}>
                  {isRu
                    ? 'Пароли, контакты, точные адреса и чувствительные сведения не сохраняются.'
                    : 'Passwords, contact details, exact addresses and sensitive details are not saved.'}
                </Text>
              </View>
              <Text variant="titleMedium" style={styles.value}>
                {userMemoryStore.facts.length}
              </Text>
            </View>
            <Button
              mode="outlined"
              disabled={userMemoryStore.facts.length === 0}
              onPress={() =>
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
                )
              }
              style={styles.button}
              textColor={theme.colors.primary}
              testID="sora-memory-clear">
              {isRu ? 'Очистить память' : 'Clear memory'}
            </Button>
          </Card.Content>
        </Card>

        <Card style={styles.card} mode="contained">
          <Card.Title
            title={isRu ? 'Поиск в интернете' : 'Internet search'}
            titleStyle={styles.cardTitle}
          />
          <Card.Content>
            <View style={styles.row}>
              <View style={styles.rowCopy}>
                <Text variant="titleMedium" style={styles.rowTitle}>
                  {isRu ? 'Актуальная информация' : 'Current information'}
                </Text>
                <Text variant="bodySmall" style={styles.rowDescription}>
                  {isRu
                    ? 'SoRa сможет искать свежие сведения и открывать найденные страницы. Внешнему поиску отправляется только поисковый запрос, а не вся переписка.'
                    : 'SoRa can search for fresh information and open pages. Only the search query is sent to the external search service, not the full conversation.'}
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
            <Text variant="bodySmall" style={styles.rowDescription}>
              {isRu
                ? 'Поиск включён без отдельного API-ключа. Есть бесплатный дневной лимит; при его исчерпании SoRa сообщит об этом и не будет выдумывать результаты.'
                : 'Search is available without a separate API key and has a free daily limit. When the limit is reached, SoRa will say so instead of inventing results.'}
            </Text>
          </Card.Content>
        </Card>

        <Card style={styles.card} mode="contained">
          <Card.Title
            title={isRu ? 'О приложении' : 'About'}
            titleStyle={styles.cardTitle}
          />
          <Card.Content>
            <Text variant="bodyMedium" style={styles.rowDescription}>
              {isRu ? 'SoRa · Ваш ИИ-помощник' : 'SoRa · Your AI assistant'}
            </Text>
            <Button
              mode="outlined"
              onPress={() => navigation.navigate(ROUTES.APP_INFO)}
              style={styles.button}
              textColor={theme.colors.primary}>
              {isRu ? 'Информация о SoRa' : 'About SoRa'}
            </Button>
          </Card.Content>
        </Card>

        <Text variant="bodySmall" style={styles.footer}>
          {isRu ? 'SoRa · ИИ, который всегда рядом' : 'SoRa · Intelligence at your side'}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
});
