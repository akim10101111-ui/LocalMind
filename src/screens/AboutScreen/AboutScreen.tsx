import React, {useContext, useMemo, useState} from 'react';
import {
  View,
  ScrollView,
  Alert,
} from 'react-native';

import DeviceInfo from 'react-native-device-info';
import Clipboard from '@react-native-clipboard/clipboard';
import {Text, Button} from 'react-native-paper';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';

import phononNotices from '../../assets/licenses/phononThirdPartyNotices.json';

import {CopyIcon, ChevronRightIcon, SoRaLogo} from '../../assets/icons';

import {Sheet} from '../../components/Sheet/Sheet';
import {MotionTouchableOpacity as TouchableOpacity} from '../../components/ui/primitives/MotionTouchableOpacity';
import {Pressable} from '../../components/ui/primitives/Pressable/Pressable';
import {useTheme} from '../../hooks';
import {createStyles} from './styles';
import {L10nContext} from '../../utils';
import {uiStore} from '../../store';
import {reflowNotice} from './reflowNotice';

const ChevronRightButtonIcon = ({color}: {color: string}) => (
  <ChevronRightIcon stroke={color} />
);

export const AboutScreen: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const styles = createStyles(theme, insets);
  const l10n = useContext(L10nContext);
  const isRu = uiStore.language === 'ru';
  const [showNotices, setShowNotices] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const noticeSections = useMemo(() => phononNotices.map(reflowNotice), []);

  const legalLinks: {
    id: 'notices';
    label: string;
    role: 'button';
    onPress: () => void;
    testID?: string;
  }[] = [
    {
      id: 'notices',
      label: l10n.about.openSourceNotices,
      role: 'button',
      onPress: () => setShowNotices(true),
      testID: 'about-open-source-notices',
    },
  ];

  const [appInfo, setAppInfo] = React.useState({
    version: '',
    build: '',
  });

  React.useEffect(() => {
    const version = DeviceInfo.getVersion();
    const buildNumber = DeviceInfo.getBuildNumber();
    setAppInfo({
      version,
      build: buildNumber,
    });
  }, []);

  const copyVersionToClipboard = () => {
    const versionString = `Version ${appInfo.version} (${appInfo.build})`;
    Clipboard.setString(versionString);
    Alert.alert(
      l10n.about.versionCopiedTitle,
      l10n.about.versionCopiedDescription,
    );
  };


  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.headerContent}>
              <SoRaLogo width={64} height={64} accessibilityLabel="Ondrix" accessibilityRole="image" />
              <Text variant="titleLarge" style={styles.title}>
                Ondrix
              </Text>
              <Text variant="bodyMedium" style={styles.description}>
                {l10n.about.description}
              </Text>
              <View style={styles.versionContainer}>
                <TouchableOpacity
                  style={styles.versionButton}
                  onPress={copyVersionToClipboard}>
                  <Text style={styles.versionText}>
                    v{appInfo.version} ({appInfo.build})
                  </Text>
                  <CopyIcon
                    width={16}
                    height={16}
                    stroke={theme.colors.textSecondary}
                  />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{l10n.about.tour}</Text>
            <Text variant="bodyMedium" style={styles.description}>
              {l10n.about.tourDescription}
            </Text>
            <Button
              mode="outlined"
              onPress={() => uiStore.replayOnboarding()}
              style={styles.actionButton}
              icon={ChevronRightButtonIcon}>
              {l10n.about.showIntroButton}
            </Button>
          </View>

          <View style={styles.section}>
        <Text style={styles.sectionTitle}>{isRu ? 'Правовая информация' : 'Legal'}</Text>
        <Button mode="outlined" onPress={() => setShowPrivacy(true)} style={styles.actionButton}>
          {isRu ? 'Политика конфиденциальности' : 'Privacy'}
        </Button>
        <Button mode="outlined" onPress={() => setShowRules(true)} style={styles.actionButton}>
          {isRu ? 'Правила использования' : 'Rules'}
        </Button>
      </View>

      <View style={styles.legalRow}>
            {legalLinks.map(link => (
              <Pressable
                key={link.id}
                accessibilityRole={link.role}
                onPress={link.onPress}
                style={styles.legalHit}
                testID={link.testID}>
                <Text style={styles.legalLink}>{link.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>


      <Sheet title={isRu ? 'Политика конфиденциальности' : 'Privacy Policy'} isVisible={showPrivacy} displayFullHeight onClose={() => setShowPrivacy(false)}>
        <Sheet.ScrollView contentContainerStyle={styles.noticesContent}>
          <Text selectable style={styles.noticesText}>{isRu
            ? 'История диалогов и сохранённая память хранятся локально на устройстве. Для генерации ответа приложение отправляет на сервер Ondrix текст сообщения и необходимый контекст текущего диалога. Сервер обрабатывает их для формирования ответа. Не отправляйте пароли, платёжные данные, секретные ключи или иную конфиденциальную информацию. Сроки хранения и удаления данных на сервере зависят от конфигурации сервиса и должны быть раскрыты его оператором. Локальные диалоги можно удалить средствами приложения.'
            : 'Chat history and saved memory are stored locally on your device. To generate a reply, Ondrix sends your message and necessary current-conversation context to its server for processing. Do not submit passwords, payment details, secret keys, or other sensitive information. Server-side retention and deletion depend on the service configuration and should be disclosed by its operator. Locally stored conversations can be deleted using app controls.'}</Text>
        </Sheet.ScrollView>
      </Sheet>
      <Sheet title={isRu ? 'Правила использования' : 'Rules of Use'} isVisible={showRules} displayFullHeight onClose={() => setShowRules(false)}>
        <Sheet.ScrollView contentContainerStyle={styles.noticesContent}>
          <Text selectable style={styles.noticesText}>{isRu
            ? 'Используя Ondrix, соблюдайте применимое законодательство; не отправляйте угрозы, материалы травли, эксплуатации или незаконный контент; не используйте сервис для мошенничества, вредоносного кода, нарушения прав, обхода защиты или причинения вреда; уважайте приватность других. Ответы ИИ могут быть неточными и не являются профессиональной медицинской, юридической или финансовой консультацией. Проверяйте результаты и отвечаете за их использование. Доступ может быть ограничен при злоупотреблении.'
            : 'When using Ondrix, comply with applicable law; do not submit threats, harassment, exploitative or unlawful material; do not use the service for fraud, malware, rights infringement, security circumvention, or harm; and respect others’ privacy. AI responses can be inaccurate and are not professional medical, legal, or financial advice. Review generated content and take responsibility for its use. Access may be limited in cases of abuse.'}</Text>
        </Sheet.ScrollView>
      </Sheet>

      <Sheet
        title={l10n.about.openSourceNotices}
        isVisible={showNotices}
        displayFullHeight
        onClose={() => setShowNotices(false)}>
        <Sheet.ScrollView
          contentContainerStyle={styles.noticesContent}
          testID="about-open-source-notices-sheet">
          <Text style={styles.noticesCredit}>
            {l10n.about.phononNoticesCredit}
          </Text>
          {noticeSections.map((section, i) => (
            <Text key={i} selectable style={styles.noticesText}>
              {section}
            </Text>
          ))}
        </Sheet.ScrollView>
      </Sheet>
    </SafeAreaView>
  );
};
