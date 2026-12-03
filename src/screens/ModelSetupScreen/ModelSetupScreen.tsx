import React, {useEffect, useRef} from 'react';
import {Animated, Platform, StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import {useTheme} from '../../hooks';
import {uiStore} from '../../store';
import {uiStore} from '../../store';
import {SoRaLogo} from '../../assets/icons';
import {OnboardingScaffold} from '../OnboardingScreens/components/OnboardingScaffold';
import {OnboardingBottomBar} from '../OnboardingScreens/components/OnboardingBottomBar';
import {useOnboardingHandlers} from '../OnboardingScreens/useOnboardingHandlers';

type FeatureProps = {
  icon: string;
  title: string;
  body: string;
  theme: ReturnType<typeof useTheme>;
};

const FeatureCard: React.FC<FeatureProps> = ({icon, title, body, theme}) => (
  <View style={[styles.featureCard, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant}]}>
    <View style={[styles.featureIcon, {backgroundColor: theme.colors.primaryContainer}]}>
      <Icon name={icon} size={21} color={theme.colors.primary} />
    </View>
    <View style={styles.featureCopy}>
      <Text style={[styles.featureTitle, {color: theme.colors.onSurface}]}>{title}</Text>
      <Text style={[styles.featureBody, {color: theme.colors.onSurfaceVariant}]}>{body}</Text>
    </View>
  </View>
);

export const ModelSetupScreen: React.FC = () => {
  const theme = useTheme();
  const isRu = uiStore.language === 'ru';
  const {finish, goBack} = useOnboardingHandlers(2);
  const entrance = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(entrance, {toValue: 1, duration: 420, useNativeDriver: true}).start();
  }, [entrance]);

  const animatedStyle = {
    opacity: entrance,
    transform: [{translateY: entrance.interpolate({inputRange: [0, 1], outputRange: [14, 0]})}],
  };

  return (
    <OnboardingScaffold
      step={2}
      layout="top"
      content={
        <Animated.View style={[styles.content, animatedStyle]}>
          <View style={styles.hero}>
            <View style={[styles.logoHalo, {backgroundColor: theme.colors.primaryContainer}]}>
              <SoRaLogo width={64} height={64} accessibilityLabel="SoRa" accessibilityRole="image" />
            </View>
            <Text style={[styles.eyebrow, {color: theme.colors.primary}]}>
              {isRu ? 'ВСЁ ГОТОВО К РАБОТЕ' : 'READY WHEN YOU ARE'}
            </Text>
            <Text accessibilityRole="header" style={[styles.title, {color: theme.colors.onBackground}]}>
              {isRu ? 'Всё нужное — в одном диалоге' : 'Everything starts with a conversation'}
            </Text>
            <Text style={[styles.description, {color: theme.colors.onSurfaceVariant}]}>
              {isRu
                ? 'SoRa помогает разобраться в вопросе, довести идею до результата и не терять ход разговора.'
                : 'SoRa helps you understand a question, turn an idea into something useful, and keep the thread of your conversation.'}
            </Text>
          </View>
          <View style={styles.features}>
            <FeatureCard theme={theme} icon="chat-processing-outline"
              title={isRu ? 'Помогает думать и создавать' : 'Think and create'}
              body={isRu ? 'Объяснения, учёба, тексты, идеи и программирование.' : 'Explanations, learning, writing, ideas, and coding.'} />
            <FeatureCard theme={theme} icon="microphone-outline"
              title={isRu ? 'Голос уже включён' : 'Voice is ready'}
              body={
                Platform.OS === 'android'
                  ? isRu
                    ? 'Диктуйте сообщения прямо в чате — модель уже включена в APK.'
                    : 'Dictate directly in chat — the speech model is included in the APK.'
                  : isRu
                    ? 'Голосовой ввод доступен на поддерживаемых устройствах; модель устанавливается один раз.'
                    : 'Voice input is available on supported devices; the model is installed once.'
              } />
            <FeatureCard theme={theme} icon="file-document-multiple-outline"
              title={isRu ? 'Работает с вашими файлами' : 'Work with your files'}
              body={isRu ? 'Прикрепляйте документы и возвращайтесь к сохранённым диалогам.' : 'Attach documents and return to your saved conversations.'} />
          </View>
          <View style={[styles.privacyNote, {backgroundColor: theme.colors.surfaceContainerLow, borderColor: theme.colors.outlineVariant}]}>
            <Icon name="shield-lock-outline" size={18} color={theme.colors.onSurfaceVariant} />
            <Text style={[styles.privacyText, {color: theme.colors.onSurfaceVariant}]}>
              {isRu
                ? 'Речь распознаётся на устройстве. Для ответов нужен интернет: текст запроса и выбранные вложения отправляются на сервер SoRa; история чатов хранится на этом устройстве.'
                : "Speech is transcribed on-device. Replies require internet: your prompt and selected attachments are sent to SoRa's server; chat history stays on this device."}
            </Text>
          </View>
        </Animated.View>
      }
      bottomBar={
        <OnboardingBottomBar
          primaryLabel={isRu ? 'Начать общение' : 'Start chatting'}
          onPrimary={finish}
          onBack={goBack}
          backAccessibilityLabel={isRu ? 'Назад' : 'Back'}
        />
      }
    />
  );
};

const styles = StyleSheet.create({
  content: {width: '100%', paddingHorizontal: 22, paddingTop: 14, paddingBottom: 20, gap: 20},
  hero: {alignItems: 'center', gap: 10, paddingHorizontal: 4},
  logoHalo: {width: 104, height: 104, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 2},
  eyebrow: {fontSize: 11, lineHeight: 16, fontWeight: '700', letterSpacing: 1.4},
  title: {fontSize: 29, lineHeight: 35, fontWeight: '700', letterSpacing: -0.8, textAlign: 'center'},
  description: {fontSize: 14, lineHeight: 21, textAlign: 'center', maxWidth: 350},
  features: {gap: 10},
  featureCard: {minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 19, borderWidth: StyleSheet.hairlineWidth},
  featureIcon: {width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center'},
  featureCopy: {flex: 1, gap: 3},
  featureTitle: {fontSize: 14, lineHeight: 19, fontWeight: '700'},
  featureBody: {fontSize: 12, lineHeight: 17},
  privacyNote: {flexDirection: 'row', alignItems: 'flex-start', gap: 9, padding: 13, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth},
  privacyText: {flex: 1, fontSize: 11, lineHeight: 16},
});
