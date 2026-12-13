import React, {useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Icon} from 'react-native-paper';
import {observer} from 'mobx-react';

import {useTheme} from '../../hooks';
import {
  searchProviderStore,
  uiStore,
} from '../../store';
import {pluginStore} from '../../store/PluginStore';
import {SearchProviderKeySheet} from '../../components/SearchProviderKeySheet';
import {MotionTouchableOpacity} from '../../components/ui/primitives/MotionTouchableOpacity';
import type {SearchProviderId} from '../../services/search/types';

interface BuiltinPlugin {
  id: string;
  names: string[];
  icon: string;
  titleRu: string;
  titleEn: string;
  descriptionRu: string;
  descriptionEn: string;
  categoryRu: string;
  categoryEn: string;
}

const BUILTIN_PLUGINS: BuiltinPlugin[] = [
  {
    id: 'read-url',
    names: ['read_url'],
    icon: 'text-box-search-outline',
    titleRu: 'Чтение сайтов',
    titleEn: 'Page reader',
    descriptionRu: 'Открывает веб-страницы и извлекает их текст для ответа.',
    descriptionEn: 'Opens web pages and extracts their text for answers.',
    categoryRu: 'Информация',
    categoryEn: 'Research',
  },
  {
    id: 'calculator',
    names: ['calculate'],
    icon: 'calculator-variant-outline',
    titleRu: 'Калькулятор',
    titleEn: 'Calculator',
    descriptionRu: 'Выполняет математические выражения без отправки данных в сеть.',
    descriptionEn: 'Evaluates mathematical expressions locally, without network requests.',
    categoryRu: 'Инструменты',
    categoryEn: 'Utilities',
  },
  {
    id: 'datetime',
    names: ['datetime'],
    icon: 'clock-time-four-outline',
    titleRu: 'Дата и время',
    titleEn: 'Date and time',
    descriptionRu: 'Работает с датами, временем и часовыми поясами.',
    descriptionEn: 'Works with dates, times and time zones.',
    categoryRu: 'Инструменты',
    categoryEn: 'Utilities',
  },
  {
    id: 'memory',
    names: ['remember_user_fact', 'forget_user_fact', 'list_user_memory'],
    icon: 'brain',
    titleRu: 'Память Ondrix',
    titleEn: 'Ondrix memory',
    descriptionRu: 'Сохраняет полезные факты по запросу и позволяет просматривать или удалять их.',
    descriptionEn: 'Saves useful facts on request and lets you review or remove them.',
    categoryRu: 'Персонализация',
    categoryEn: 'Personalization',
  },
  {
    id: 'website',
    names: ['create_website', 'render_html'],
    icon: 'web',
    titleRu: 'Создание сайтов',
    titleEn: 'Website builder',
    descriptionRu: 'Создаёт сайты из нескольких файлов и открывает локальный предпросмотр в чате.',
    descriptionEn: 'Creates multi-file websites and opens a local preview in chat.',
    categoryRu: 'Разработка',
    categoryEn: 'Development',
  },
];

const PROVIDERS: Array<{
  id: SearchProviderId;
  monogram: string;
  descriptionRu: string;
  descriptionEn: string;
}> = [
  {
    id: 'you',
    monogram: 'Y',
    descriptionRu: 'Поиск в интернете без обязательного API-ключа.',
    descriptionEn: 'Web search with no required API key.',
  },
  {
    id: 'brave',
    monogram: 'B',
    descriptionRu: 'Поисковый индекс Brave. Нужен API-ключ.',
    descriptionEn: 'Brave search index. Requires an API key.',
  },
  {
    id: 'exa',
    monogram: 'EX',
    descriptionRu: 'Семантический поиск Exa. Нужен API-ключ.',
    descriptionEn: 'Exa semantic search. Requires an API key.',
  },
  {
    id: 'tavily',
    monogram: 'T',
    descriptionRu: 'Поиск и извлечение источников для ИИ. Нужен API-ключ.',
    descriptionEn: 'Search and source retrieval for AI. Requires an API key.',
  },
  {
    id: 'firecrawl',
    monogram: 'FC',
    descriptionRu: 'Поиск и обработка веб-страниц. Нужен API-ключ.',
    descriptionEn: 'Web search and page extraction. Requires an API key.',
  },
];

export const PluginsScreen: React.FC = observer(() => {
  const theme = useTheme();
  const isRu = uiStore.language === 'ru';
  const [hydrated, setHydrated] = useState(false);
  const [keySheetProvider, setKeySheetProvider] =
    useState<SearchProviderId | null>(null);
  const styles = useMemo(() => createStyles(theme), [theme]);

  useEffect(() => {
    let active = true;
    pluginStore.ready.finally(() => {
      if (active) setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const connectProvider = (providerId: SearchProviderId) => {
    if (providerId === 'you') {
      searchProviderStore.activateFreeSearch();
      pluginStore.setEnabled('web_search', true);
      return;
    }
    if (searchProviderStore.hasKey(providerId)) {
      searchProviderStore.setActiveProvider(providerId);
      searchProviderStore.setConsent(true);
      pluginStore.setEnabled('web_search', true);
      return;
    }
    setKeySheetProvider(providerId);
  };

  const dismissKeySheet = () => {
    const providerId = keySheetProvider;
    setKeySheetProvider(null);
    if (providerId && searchProviderStore.hasKey(providerId)) {
      searchProviderStore.setActiveProvider(providerId);
      searchProviderStore.setConsent(true);
      pluginStore.setEnabled('web_search', true);
    }
  };

  const disconnectSearch = () => {
    searchProviderStore.setConsent(false);
    pluginStore.setEnabled('web_search', false);
  };

  const connectedCount =
    BUILTIN_PLUGINS.filter(plugin =>
      plugin.names.every(name => pluginStore.isEnabled(name)),
    ).length + (searchProviderStore.canSearch && pluginStore.isEnabled('web_search') ? 1 : 0);

  if (!hydrated) {
    return (
      <SafeAreaView style={styles.loading}>
        <ActivityIndicator color={theme.colors.onSurface} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={styles.heroIcon}>
            <Icon source="puzzle-outline" size={25} color={theme.colors.onSurface} />
          </View>
          <Text style={styles.heroTitle}>
            {isRu ? 'Плагины Ondrix' : 'Ondrix plugins'}
          </Text>
          <Text style={styles.heroDescription}>
            {isRu
              ? 'Подключай инструменты, которыми ИИ сможет пользоваться в переписке. Ключи провайдеров хранятся в защищённом хранилище устройства.'
              : 'Connect tools that the AI can use in chat. Provider keys are stored in the device secure storage.'}
          </Text>
          <View style={styles.connectedSummary}>
            <View style={styles.statusDot} />
            <Text style={styles.connectedSummaryText}>
              {connectedCount} {isRu ? 'подключено' : 'connected'}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>
              {isRu ? 'Поиск в интернете' : 'Web search'}
            </Text>
            <Text style={styles.sectionCaption}>
              {isRu ? 'Выбери одного провайдера' : 'Choose one provider'}
            </Text>
          </View>
          {PROVIDERS.map(provider => {
            const isActive =
              searchProviderStore.canSearch &&
              pluginStore.isEnabled('web_search') &&
              searchProviderStore.activeProviderId === provider.id;
            const hasKey =
              searchProviderStore.isKeyOptional(provider.id) ||
              searchProviderStore.hasKey(provider.id);
            return (
              <View key={provider.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={[styles.providerLogo, isActive && styles.providerLogoActive]}>
                    <Text style={styles.providerMonogram}>{provider.monogram}</Text>
                  </View>
                  <View style={styles.cardCopy}>
                    <Text style={styles.cardTitle}>
                      {searchProviderStore.providers.find(p => p.id === provider.id)?.label}
                    </Text>
                    <Text style={styles.cardDescription}>
                      {isRu ? provider.descriptionRu : provider.descriptionEn}
                    </Text>
                  </View>
                </View>
                <View style={styles.cardFooter}>
                  <Text style={[styles.connectionLabel, isActive && styles.connectionLabelActive]}>
                    {isActive
                      ? isRu ? 'Подключено' : 'Connected'
                      : hasKey
                        ? isRu ? 'Готов к подключению' : 'Ready to connect'
                        : isRu ? 'Требуется ключ' : 'API key required'}
                  </Text>
                  <MotionTouchableOpacity
                    onPress={() =>
                      isActive
                        ? disconnectSearch()
                        : connectProvider(provider.id)
                    }
                    accessibilityRole="button"
                    accessibilityLabel={
                      isRu ? 'Подключить ' + searchProviderStore.providers.find(p => p.id === provider.id)?.label : 'Connect ' + searchProviderStore.providers.find(p => p.id === provider.id)?.label
                    }
                    testID={`plugin-provider-connect-${provider.id}`}>
                    <Text style={isActive ? styles.disconnectButton : styles.connectButton}>
                      {isActive
                        ? isRu ? 'Отключить' : 'Disconnect'
                        : isRu ? 'Подключить' : 'Connect'}
                    </Text>
                  </MotionTouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>
              {isRu ? 'Встроенные инструменты' : 'Built-in tools'}
            </Text>
            <Text style={styles.sectionCaption}>
              {isRu ? 'Работают внутри Ondrix' : 'Run inside Ondrix'}
            </Text>
          </View>
          {BUILTIN_PLUGINS.map(plugin => {
            const enabled = plugin.names.every(name => pluginStore.isEnabled(name));
            return (
              <View key={plugin.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.pluginLogo}>
                    <Icon source={plugin.icon} size={22} color={theme.colors.onSurface} />
                  </View>
                  <View style={styles.cardCopy}>
                    <Text style={styles.cardTitle}>
                      {isRu ? plugin.titleRu : plugin.titleEn}
                    </Text>
                    <Text style={styles.cardDescription}>
                      {isRu ? plugin.descriptionRu : plugin.descriptionEn}
                    </Text>
                    <View style={styles.categoryBadge}>
                      <Text
                        style={styles.categoryBadgeText}
                        testID={`plugin-category-${plugin.id}`}>
                        {isRu ? plugin.categoryRu : plugin.categoryEn}
                      </Text>
                    </View>
                  </View>
                </View>
                <View style={styles.cardFooter}>
                  <Text style={[styles.connectionLabel, enabled && styles.connectionLabelActive]}>
                    {enabled
                      ? isRu ? 'Подключено' : 'Connected'
                      : isRu ? 'Не подключено' : 'Not connected'}
                  </Text>
                  <MotionTouchableOpacity
                    onPress={() => pluginStore.setManyEnabled(plugin.names, !enabled)}
                    accessibilityRole="button"
                    accessibilityLabel={
                      isRu ? 'Изменить подключение ' + plugin.titleRu : 'Toggle ' + plugin.titleEn
                    }
                    testID={`plugin-connect-${plugin.id}`}>
                    <Text style={enabled ? styles.disconnectButton : styles.connectButton}>
                      {enabled
                        ? isRu ? 'Отключить' : 'Disconnect'
                        : isRu ? 'Подключить' : 'Connect'}
                    </Text>
                  </MotionTouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.footnote}>
          <Icon source="shield-lock-outline" size={17} color={theme.colors.onSurfaceVariant} />
          <Text style={styles.footnoteText}>
            {isRu
              ? 'Подключение здесь включает только функции, уже реализованные в приложении. Внешние сервисы не подключаются без их собственного API-ключа.'
              : 'Only capabilities already implemented in the app can be connected here. External providers require their own API key.'}
          </Text>
        </View>
      </ScrollView>

      <SearchProviderKeySheet
        isVisible={keySheetProvider !== null}
        providerId={keySheetProvider ?? 'brave'}
        providerLabel={
          searchProviderStore.providers.find(p => p.id === (keySheetProvider ?? 'brave'))?.label ?? 'Search provider'
        }
        onDismiss={dismissKeySheet}
      />
    </SafeAreaView>
  );
});

const createStyles = (theme: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    loading: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.background,
    },
    content: {
      paddingHorizontal: 18,
      paddingTop: 16,
      paddingBottom: 30,
      gap: 24,
    },
    hero: {
      padding: 18,
      borderRadius: 22,
      backgroundColor: theme.colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.outlineVariant,
      gap: 9,
    },
    heroIcon: {
      width: 48,
      height: 48,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surfaceVariant,
    },
    heroTitle: {
      color: theme.colors.onSurface,
      fontSize: 22,
      fontWeight: '700',
      letterSpacing: -0.5,
    },
    heroDescription: {
      color: theme.colors.onSurfaceVariant,
      fontSize: 13,
      lineHeight: 19,
    },
    connectedSummary: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      marginTop: 2,
      paddingHorizontal: 11,
      paddingVertical: 7,
      borderRadius: 20,
      backgroundColor: theme.colors.surfaceVariant,
    },
    statusDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: theme.colors.onSurface,
    },
    connectedSummaryText: {
      color: theme.colors.onSurface,
      fontSize: 11,
      fontWeight: '700',
    },
    section: {
      gap: 10,
    },
    sectionHeading: {
      gap: 3,
      marginBottom: 2,
    },
    sectionTitle: {
      color: theme.colors.onSurface,
      fontSize: 17,
      fontWeight: '700',
    },
    sectionCaption: {
      color: theme.colors.onSurfaceVariant,
      fontSize: 11,
    },
    card: {
      padding: 14,
      borderRadius: 18,
      backgroundColor: theme.colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.outlineVariant,
      gap: 12,
    },
    cardTop: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    providerLogo: {
      width: 44,
      height: 44,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surfaceVariant,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.outlineVariant,
    },
    providerLogoActive: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    providerMonogram: {
      color: theme.colors.onSurface,
      fontSize: 14,
      fontWeight: '800',
      letterSpacing: -0.5,
    },
    pluginLogo: {
      width: 44,
      height: 44,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surfaceVariant,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.outlineVariant,
    },
    cardCopy: {
      flex: 1,
      minWidth: 0,
      gap: 4,
    },
    categoryBadge: {
      alignSelf: 'flex-start',
      marginTop: 4,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 8,
      backgroundColor: theme.colors.surfaceVariant,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.outlineVariant,
    },
    categoryBadgeText: {
      color: theme.colors.onSurfaceVariant,
      fontSize: 10,
      fontWeight: '700',
      letterSpacing: 0.15,
    },
    cardTitle: {
      color: theme.colors.onSurface,
      fontSize: 14,
      fontWeight: '700',
    },
    cardDescription: {
      color: theme.colors.onSurfaceVariant,
      fontSize: 11,
      lineHeight: 16,
    },
    cardFooter: {
      minHeight: 34,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.outlineVariant,
      paddingTop: 10,
    },
    connectionLabel: {
      color: theme.colors.onSurfaceVariant,
      fontSize: 11,
      fontWeight: '500',
    },
    connectionLabelActive: {
      color: theme.colors.onSurface,
      fontWeight: '700',
    },
    connectButton: {
      color: theme.colors.onSurface,
      fontSize: 12,
      fontWeight: '700',
    },
    disconnectButton: {
      color: theme.colors.onSurfaceVariant,
      fontSize: 12,
      fontWeight: '600',
    },
    footnote: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 9,
      paddingHorizontal: 2,
    },
    footnoteText: {
      flex: 1,
      color: theme.colors.onSurfaceVariant,
      fontSize: 10,
      lineHeight: 15,
    },
  });
