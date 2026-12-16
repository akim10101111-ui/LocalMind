import React from 'react';
import {StyleSheet} from 'react-native';
import {Text} from 'react-native-paper';

import {useTheme} from '../../hooks';
import {Sheet} from '../Sheet/Sheet';

export type LegalDocument = 'privacy' | 'rules';

type LegalDocumentSheetProps = {
  document: LegalDocument | null;
  language: string;
  onClose: () => void;
  testIDPrefix?: string;
};

const copy = {
  ru: {
    privacyTitle: 'Конфиденциальность',
    privacy: 'История диалогов и сохранённая память хранятся локально на устройстве. Для генерации ответа Ondrix отправляет на сервер текст вашего сообщения и необходимый контекст текущего диалога. Сервер обрабатывает их и возвращает ответ. Полная история чатов, контакты, фотографии и другие файлы устройства автоматически не отправляются. Если вы явно просите вспомнить прошлый разговор, приложение ищет подходящий фрагмент локально и передаёт только выбранный контекст. Вложения, которые вы сами добавляете к сообщению, отправляются для обработки этого запроса. Голосовая диктовка распознаётся на устройстве. Не отправляйте пароли, платёжные данные, секретные ключи или другую конфиденциальную информацию. Условия хранения данных на сервере зависят от его оператора. Локальную историю можно удалить средствами приложения.',
    rulesTitle: 'Правила использования',
    rules: 'Используя Ondrix, соблюдайте применимое законодательство и уважайте права и приватность других людей. Не используйте приложение для мошенничества, угроз, травли, распространения вредоносного кода, нарушения авторских прав, обхода защиты или причинения вреда. Не отправляйте незаконные материалы и конфиденциальные данные. Ответы ИИ могут быть неточными, неполными или устаревшими и не заменяют профессиональную медицинскую, юридическую или финансовую консультацию. Проверяйте важные сведения и самостоятельно отвечайте за использование результатов. Доступность сервиса зависит от сети и работы сервера; доступ может быть ограничен при злоупотреблении.',
  },
  en: {
    privacyTitle: 'Privacy',
    privacy: 'Chat history and saved memory are stored locally on your device. To generate a reply, Ondrix sends your message and the necessary current-conversation context to its server for processing. The server returns the generated response. Your full chat archive, contacts, photos, and other device files are not automatically uploaded. When you explicitly ask the app to recall an earlier conversation, it searches locally and sends only the selected relevant excerpt. Files you explicitly attach to a message are sent for processing that request. Voice dictation is transcribed on-device. Do not submit passwords, payment details, secret keys, or other sensitive information. Server-side retention depends on the service operator. You can delete locally stored conversations using the app controls.',
    rulesTitle: 'Terms of use',
    rules: 'When using Ondrix, comply with applicable law and respect other people’s rights and privacy. Do not use the app for fraud, threats, harassment, malware distribution, copyright infringement, security circumvention, or harm. Do not submit unlawful material or confidential data. AI responses can be inaccurate, incomplete, or outdated and do not replace professional medical, legal, or financial advice. Verify important information and take responsibility for how you use generated content. Service availability depends on the network and server; access may be restricted in cases of abuse.',
  },
} as const;

export const LegalDocumentSheet: React.FC<LegalDocumentSheetProps> = ({
  document,
  language,
  onClose,
  testIDPrefix,
}) => {
  const theme = useTheme();
  const isPrivacy = document !== 'rules';
  const localized = language === 'ru' ? copy.ru : copy.en;

  return (
    <Sheet
      title={isPrivacy ? localized.privacyTitle : localized.rulesTitle}
      isVisible={document !== null}
      displayFullHeight
      onClose={onClose}>
      <Sheet.ScrollView
        testID={
          testIDPrefix
            ? `${testIDPrefix}-${isPrivacy ? 'privacy' : 'rules'}-content`
            : undefined
        }
        contentContainerStyle={styles.content}>
        <Text selectable style={[styles.text, {color: theme.colors.onSurface}]}>
          {isPrivacy ? localized.privacy : localized.rules}
        </Text>
      </Sheet.ScrollView>
    </Sheet>
  );
};

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  text: {fontSize: 14, lineHeight: 22},
});
