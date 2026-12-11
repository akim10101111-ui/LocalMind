import React, {useMemo} from 'react';
import {Alert, Platform, ScrollView, StyleSheet, View} from 'react-native';
import {observer} from 'mobx-react';
import {useNavigation} from '@react-navigation/native';
import {Button, Divider, Switch, Text} from 'react-native-paper';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Sheet} from '../../components/Sheet/Sheet';

import {LanguageSelector} from '../../components/LanguageSelector/LanguageSelector';
import {useTheme} from '../../hooks';
import {
  asrStore,
  chatSessionStore,
  ttsStore,
  uiStore,
  searchProviderStore,
  userMemoryStore,
  appLockStore,
} from '../../store';
import {ROUTES} from '../../utils/navigationConstants';

export const SettingsScreen: React.FC = observer(() => {
  const [legalDocument, setLegalDocument] = React.useState<'privacy' | 'rules' | null>(null);
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const isRu = uiStore.language === 'ru';

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {flex: 1, backgroundColor: theme.colors.background},
        content: {
          paddingHorizontal: 20,
          paddingTop: 22,
          paddingBottom: 40,
          gap: 20,
          width: '100%',
          maxWidth: 680,
          alignSelf: 'center',
        },
        header: {gap: 6, paddingBottom: 2},
        heading: {
          color: theme.colors.onBackground,
          fontFamily: 'Inter-Medium',
          fontSize: 30,
          lineHeight: 36,
          fontWeight: '500',
          letterSpacing: -0.8,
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
          backgroundColor: theme.colors.surface,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: theme.colors.outlineVariant,
          overflow: 'hidden',
        },
        row: {
          minHeight: 64,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
          paddingVertical: 11,
        },
        rowCopy: {flex: 1, gap: 3, minWidth: 0},
        rowTitle: {
          color: theme.colors.onSurface,
          fontFamily: 'Inter-Medium',
          fontSize: 15,
          lineHeight: 21,
          fontWeight: '500',
        },
        rowDescription: {
          color: theme.colors.onSurfaceVariant,
          fontSize: 13,
          lineHeight: 18,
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
        legalContent: {paddingHorizontal: 20, paddingBottom: 32},
        legalText: {
          color: theme.colors.onSurface,
          fontSize: 14,
          lineHeight: 22,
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
                accessibilityLabel={isRu ? 'Тёмная тема' : 'Dark theme'}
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
                accessibilityLabel={isRu ? 'Озвучивание ответов' : 'Read replies aloud'}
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
                  {isRu ? 'Модель распознавания уже входит в приложение. Отдельная загрузка не нужна.' : 'Speech recognition is bundled with the app. No separate download is needed.'}
                </Text>
              </View>
              <Switch
                accessibilityLabel={isRu ? 'Голосовой ввод' : 'Voice input'}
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
                    : 'Save facts you ask Ondrix to remember. They stay on this device and can be used as reply context.'}
                </Text>
              </View>
              <Switch
                accessibilityLabel={isRu ? 'Помнить между чатами' : 'Remember across chats'}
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
          <Text style={styles.sectionTitle}>{isRu ? 'Безопасность' : 'Security'}</Text>
          <View style={styles.group}>
            <View style={styles.row}>
              <View style={styles.rowCopy}>
                <Text style={styles.rowTitle}>{isRu ? 'Блокировка Ondrix' : 'App lock'}</Text>
                <Text style={styles.rowDescription}>
                  {appLockStore.available
                    ? isRu
                      ? Platform.OS === 'android'
                        ? 'Запрашивать отпечаток пальца при возвращении в приложение.'
                        : 'Запрашивать Face ID или Touch ID при возвращении в приложение.'
                      : Platform.OS === 'android'
                        ? 'Require fingerprint authentication when returning to the app.'
                        : 'Require Face ID or Touch ID when returning to the app.'
                    : isRu
                      ? Platform.OS === 'android'
                        ? 'Для включения настрой отпечаток пальца в параметрах устройства.'
                        : 'Для включения настрой Face ID или Touch ID в параметрах устройства.'
                      : Platform.OS === 'android'
                        ? 'Set up fingerprint authentication in device settings to enable app lock.'
                        : 'Set up Face ID or Touch ID in device settings to enable app lock.'}
                </Text>
              </View>
              <Switch
                accessibilityLabel={isRu ? 'Блокировка Ondrix' : 'App lock'}
                testID="sora-app-lock-enabled"
                value={appLockStore.enabled}
                disabled={!appLockStore.available && !appLockStore.enabled}
                onValueChange={async value => {
                  try {
                    if (value) await appLockStore.enable();
                    else await appLockStore.disable();
                  } catch (error) {
                    Alert.alert(
                      isRu ? 'Не удалось изменить защиту' : 'Could not change app lock',
                      error instanceof Error ? error.message : (isRu ? 'Попробуй ещё раз.' : 'Please try again.'),
                    );
                  }
                }}
              />
            </View>
          </View>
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
                accessibilityLabel={isRu ? 'Актуальная информация' : 'Current information'}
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
          <Text style={styles.sectionTitle}>{isRu ? 'Конфиденциальность и правила' : 'Privacy and terms'}</Text>
          <View style={styles.group}>
            <View style={styles.row}>
              <View style={styles.rowCopy}>
                <Text style={styles.rowTitle}>{isRu ? 'Конфиденциальность' : 'Privacy'}</Text>
                <Text style={styles.rowDescription}>{isRu ? 'Что приложение хранит и отправляет.' : 'What the app stores and sends.'}</Text>
              </View>
              <Button mode="text" compact onPress={() => setLegalDocument('privacy')} testID="settings-privacy-open">{isRu ? 'Просмотреть' : 'Read'}</Button>
            </View>
            <Divider style={styles.divider} />
            <View style={styles.row}>
              <View style={styles.rowCopy}>
                <Text style={styles.rowTitle}>{isRu ? 'Правила использования' : 'Terms of use'}</Text>
                <Text style={styles.rowDescription}>{isRu ? 'Основные условия безопасного использования.' : 'Basic conditions for responsible use.'}</Text>
              </View>
              <Button mode="text" compact onPress={() => setLegalDocument('rules')} testID="settings-rules-open">{isRu ? 'Просмотреть' : 'Read'}</Button>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{isRu ? 'О приложении' : 'About'}</Text>
          <View style={styles.group}>
            <View style={styles.row}>
              <View style={styles.rowCopy}>
                <Text style={styles.rowTitle}>Ondrix</Text>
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

        <Text style={styles.footer}>
          {isRu ? 'Ondrix · Твои настройки остаются под твоим контролем.' : 'Ondrix · Your preferences stay under your control.'}
        </Text>
      </ScrollView>
      <Sheet
        title={isRu ? 'Конфиденциальность' : 'Privacy'}
        isVisible={legalDocument === 'privacy'}
        displayFullHeight
        onClose={() => setLegalDocument(null)}>
        <Sheet.ScrollView
          testID="settings-privacy-content"
          contentContainerStyle={styles.legalContent}>
          <Text selectable style={styles.legalText}>
            {isRu
              ? 'История диалогов и сохранённая память хранятся локально на устройстве. Для генерации ответа Ondrix отправляет на сервер текст вашего сообщения и необходимый контекст текущего диалога. Сервер обрабатывает их и возвращает ответ. Полная история чатов, контакты, фотографии и другие файлы устройства автоматически не отправляются. Если вы явно просите вспомнить прошлый разговор, приложение ищет подходящий фрагмент локально и передаёт только выбранный контекст. Не отправляйте пароли, платёжные данные, секретные ключи или другую конфиденциальную информацию. Условия хранения данных на сервере зависят от его оператора. Локальную историю можно удалить средствами приложения.'
              : 'Chat history and saved memory are stored locally on your device. To generate a reply, Ondrix sends your message and the necessary current-conversation context to its server for processing. The server returns the generated response. Your full chat archive, contacts, photos, and other device files are not automatically uploaded. When you explicitly ask the app to recall an earlier conversation, it searches locally and sends only the selected relevant excerpt. Do not submit passwords, payment details, secret keys, or other sensitive information. Server-side retention depends on the service operator. You can delete locally stored conversations using the app controls.'}
          </Text>
        </Sheet.ScrollView>
      </Sheet>
      <Sheet
        title={isRu ? 'Правила использования' : 'Terms of use'}
        isVisible={legalDocument === 'rules'}
        displayFullHeight
        onClose={() => setLegalDocument(null)}>
        <Sheet.ScrollView
          testID="settings-rules-content"
          contentContainerStyle={styles.legalContent}>
          <Text selectable style={styles.legalText}>
            {isRu
              ? 'Используя Ondrix, соблюдайте применимое законодательство и уважайте права и приватность других людей. Не используйте приложение для мошенничества, угроз, травли, распространения вредоносного кода, нарушения авторских прав, обхода защиты или причинения вреда. Не отправляйте незаконные материалы и конфиденциальные данные. Ответы ИИ могут быть неточными, неполными или устаревшими и не заменяют профессиональную медицинскую, юридическую или финансовую консультацию. Проверяйте важные сведения и самостоятельно отвечайте за использование результатов. Доступность сервиса зависит от сети и работы сервера; доступ может быть ограничен при злоупотреблении.'
              : 'When using Ondrix, comply with applicable law and respect other people’s rights and privacy. Do not use the app for fraud, threats, harassment, malware distribution, copyright infringement, security circumvention, or harm. Do not submit unlawful material or confidential data. AI responses can be inaccurate, incomplete, or outdated and do not replace professional medical, legal, or financial advice. Verify important information and take responsibility for how you use generated content. Service availability depends on the network and server; access may be restricted in cases of abuse.'}
          </Text>
        </Sheet.ScrollView>
      </Sheet>
    </SafeAreaView>
  );
});
