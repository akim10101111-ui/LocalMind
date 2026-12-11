import React, {useState} from 'react';
import {Alert, Pressable, StyleSheet, View} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Checkbox, Text} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import {useTheme} from '../../hooks';
import {
  LegalDocumentSheet,
  type LegalDocument,
} from '../../components/LegalDocumentSheet/LegalDocumentSheet';
import {uiStore} from '../../store';
import {OnboardingScaffold} from '../OnboardingScreens/components/OnboardingScaffold';
import {OnboardingBottomBar} from '../OnboardingScreens/components/OnboardingBottomBar';
import {useOnboardingHandlers} from '../OnboardingScreens/useOnboardingHandlers';

const CONSENT_STORAGE_KEY = 'ondrix.legalConsent.v1';

export const LegalConsentScreen: React.FC = () => {
  const theme = useTheme();
  const isRu = uiStore.language === 'ru';
  const {finish, goBack, isFinishing} = useOnboardingHandlers(2);
  const [accepted, setAccepted] = useState(false);
  const [legalDocument, setLegalDocument] = useState<LegalDocument | null>(
    null,
  );

  const complete = async () => {
    if (!accepted || isFinishing) {
      return;
    }

    try {
      await AsyncStorage.setItem(
        CONSENT_STORAGE_KEY,
        JSON.stringify({accepted: true, at: new Date().toISOString()}),
      );
    } catch {
      Alert.alert(
        isRu ? 'Не удалось сохранить согласие' : 'Could not save consent',
        isRu ? 'Попробуйте ещё раз.' : 'Please try again.',
      );
      return;
    }

    await finish();
  };

  return (
    <>
      <OnboardingScaffold
        step={2}
        layout="top"
        content={
          <View style={styles.content}>
            <View
              style={[
                styles.heroIcon,
                {backgroundColor: theme.colors.primaryContainer},
              ]}>
              <Icon
                name="chat-processing-outline"
                size={34}
                color={theme.colors.primary}
              />
            </View>

            <Text
              accessibilityRole="header"
              style={[styles.title, {color: theme.colors.onBackground}]}>
              {isRu ? 'Готовы начать?' : 'Ready to chat?'}
            </Text>

            <Text
              style={[styles.subtitle, {color: theme.colors.onSurfaceVariant}]}>
              {isRu
                ? 'Задавайте вопросы, работайте с идеями и возвращайтесь к сохранённым диалогам.'
                : 'Ask questions, work through ideas, and return to your saved conversations.'}
            </Text>

            <View
              style={[
                styles.infoRow,
                {
                  backgroundColor: theme.colors.surfaceContainerLow,
                  borderColor: theme.colors.outlineVariant,
                },
              ]}>
              <Icon
                name="shield-check-outline"
                size={20}
                color={theme.colors.primary}
              />
              <Text
                style={[
                  styles.infoText,
                  {color: theme.colors.onSurfaceVariant},
                ]}>
                {isRu
                  ? 'История хранится на устройстве. Для ответов нужен интернет; запросы передаются серверу ИИ.'
                  : 'History stays on-device. Replies need internet; prompts are sent to the AI server.'}
              </Text>
            </View>

            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{checked: accepted}}
              onPress={() => setAccepted(value => !value)}
              style={styles.consentRow}
              testID="onboarding-consent-checkbox">
              <Checkbox
                status={accepted ? 'checked' : 'unchecked'}
                accessibilityLabel={
                  isRu
                    ? 'Согласие с политикой и правилами'
                    : 'Agree to privacy and usage rules'
                }
              />
              <Text style={[styles.consentText, {color: theme.colors.onSurface}]}>
                {isRu
                  ? 'Я ознакомился(лась) с конфиденциальностью и правилами и согласен(на) продолжить.'
                  : 'I have read the privacy notice and usage rules and agree to continue.'}
              </Text>
            </Pressable>

            <View style={styles.links}>
              <Pressable
                onPress={() => setLegalDocument('privacy')}
                accessibilityRole="link"
                testID="onboarding-privacy-open">
                <Text style={[styles.link, {color: theme.colors.primary}]}>
                  {isRu ? 'Конфиденциальность' : 'Privacy notice'}
                </Text>
              </Pressable>
              <Text style={{color: theme.colors.onSurfaceVariant}}>·</Text>
              <Pressable
                onPress={() => setLegalDocument('rules')}
                accessibilityRole="link"
                testID="onboarding-rules-open">
                <Text style={[styles.link, {color: theme.colors.primary}]}>
                  {isRu ? 'Правила' : 'Usage rules'}
                </Text>
              </Pressable>
            </View>
          </View>
        }
        bottomBar={
          <OnboardingBottomBar
            primaryLabel={isRu ? 'Перейти к боту' : 'Start chatting'}
            onPrimary={complete}
            primaryDisabled={!accepted || isFinishing}
            onBack={goBack}
            backAccessibilityLabel={isRu ? 'Назад' : 'Back'}
          />
        }
      />

      <LegalDocumentSheet
        document={legalDocument}
        language={uiStore.language}
        onClose={() => setLegalDocument(null)}
        testIDPrefix="onboarding"
      />
    </>
  );
};

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 18,
    alignItems: 'center',
    gap: 18,
  },
  heroIcon: {
    width: 76,
    height: 76,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '700',
    letterSpacing: -0.8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 360,
  },
  infoRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  consentRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
  },
  consentText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  links: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  link: {
    fontSize: 13,
    fontWeight: '600',
  },
});
