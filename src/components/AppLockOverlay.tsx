import React, {useEffect, useRef} from 'react';
import {AppState, StyleSheet, View} from 'react-native';
import {Pressable} from './ui/primitives/Pressable/Pressable';
import {observer} from 'mobx-react';
import {Text} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {useTheme} from '../hooks';
import {appLockStore, uiStore} from '../store';

export const AppLockOverlay: React.FC = observer(() => {
  const theme = useTheme();
  const isRu = uiStore.language === 'ru';
  const lockInitialized = appLockStore.initialized;
  const lockActive = appLockStore.locked;
  const unlockInProgress = appLockStore.unlocking;

  useEffect(() => {
    appLockStore.initialize();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'background') appLockStore.markBackgrounded();
      if (state === 'active') appLockStore.resumeFromBackground();
    });
    return () => subscription.remove();
  }, []);

  // Attempt automatically once per lock cycle. A cancelled biometric
  // prompt leaves the app locked; it must not immediately reopen itself in a
  // loop. The visible button remains the explicit retry affordance.
  const automaticAttemptedRef = useRef(false);
  useEffect(() => {
    if (!lockInitialized || !lockActive) {
      automaticAttemptedRef.current = false;
      return;
    }
    if (!unlockInProgress && !automaticAttemptedRef.current) {
      automaticAttemptedRef.current = true;
      void appLockStore.unlock();
    }
  }, [lockInitialized, lockActive, unlockInProgress]);

  if (!appLockStore.initialized || !appLockStore.locked) return null;

  return (
    <View style={[styles.overlay, {backgroundColor: theme.colors.background}]} accessibilityViewIsModal testID="sora-app-lock-overlay">
      <View style={[styles.iconSurface, {backgroundColor: theme.colors.surfaceContainerHigh}]}>
        <Icon name="fingerprint" size={42} color={theme.colors.primary} />
      </View>
      <Text style={[styles.brand, {color: theme.colors.onSurface}]}>SoRa</Text>
      <Text style={[styles.title, {color: theme.colors.onSurface}]}>
        {isRu ? 'Приложение заблокировано' : 'SoRa is locked'}
      </Text>
      <Text style={[styles.description, {color: theme.colors.onSurfaceVariant}]}>
        {isRu ? 'Подтверди личность, чтобы вернуться к своим диалогам.' : 'Authenticate to return to your conversations.'}
      </Text>
      {appLockStore.error ? <Text style={[styles.error, {color: theme.colors.error}]}>{appLockStore.error}</Text> : null}
      <Pressable
        onPress={() => appLockStore.unlock()}
        disabled={appLockStore.unlocking}
        style={[styles.unlockButton, {backgroundColor: theme.colors.primary, opacity: appLockStore.unlocking ? styles.unlocking.opacity : 1}]}
        accessibilityRole="button"
        accessibilityLabel={isRu ? 'Разблокировать SoRa' : 'Unlock SoRa'}
        testID="sora-app-lock-unlock">
        <Icon name="lock-open-variant" size={18} color={theme.colors.onPrimary} />
        <Text style={[styles.unlockText, {color: theme.colors.onPrimary}]}>
          {appLockStore.unlocking ? (isRu ? 'Проверка…' : 'Checking…') : (isRu ? 'Разблокировать' : 'Unlock')}
        </Text>
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  overlay: {...StyleSheet.absoluteFill, zIndex: 10000, elevation: 10000, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32},
  iconSurface: {width: 88, height: 88, borderRadius: 30, alignItems: 'center', justifyContent: 'center', marginBottom: 24},
  brand: {fontFamily: 'Inter-SemiBold', fontSize: 26, letterSpacing: -0.6},
  title: {marginTop: 14, fontSize: 19, lineHeight: 25, fontWeight: '700', textAlign: 'center'},
  description: {marginTop: 8, fontSize: 14, lineHeight: 21, textAlign: 'center', maxWidth: 300},
  error: {marginTop: 12, textAlign: 'center', fontSize: 13, lineHeight: 18},
  unlockButton: {minHeight: 50, paddingHorizontal: 24, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 28, minWidth: 190},
  unlocking: {opacity: 0.65},
  unlockText: {fontSize: 15, lineHeight: 20, fontWeight: '700'},
});
