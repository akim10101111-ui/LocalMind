import React from 'react';
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import DeviceInfo from 'react-native-device-info';
import {useTheme} from '../hooks';
import {MotionModal} from './ui/primitives/MotionModal';
import {Pressable} from './ui/primitives/Pressable/Pressable';
import {uiStore} from '../store';

type UpdateManifest = {
  version: string;
  title: string;
  notes: string[];
  downloadUrl: string;
};

const MANIFEST_URL =
  'https://github.com/akim10101111-ui/LocalMind/releases/download/android-apk-latest/update.json';

const compareVersions = (left: string, right: string) => {
  const a = left.split('.').map(Number);
  const b = right.split('.').map(Number);
  for (let i = 0; i < 3; i += 1) {
    const difference = (a[i] || 0) - (b[i] || 0);
    if (difference !== 0) {
      return difference;
    }
  }
  return 0;
};

export const AppUpdatePrompt = () => {
  const theme = useTheme();
  const isRu = uiStore.language === 'ru';
  const [update, setUpdate] = React.useState<UpdateManifest | null>(null);
  const [visible, setVisible] = React.useState(false);
  const [checking, setChecking] = React.useState(false);
  const [opening, setOpening] = React.useState(false);
  const [error, setError] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    const checkForUpdate = async () => {
      setChecking(true);
      try {
        const response = await fetch(MANIFEST_URL, {
          headers: {Accept: 'application/json'},
        });
        if (!response.ok) {
          throw new Error('Update manifest request failed');
        }
        const manifest = (await response.json()) as UpdateManifest;
        if (
          active &&
          manifest.version &&
          Array.isArray(manifest.notes) &&
          typeof manifest.downloadUrl === 'string' &&
          (manifest.downloadUrl.startsWith('https://') ||
            manifest.downloadUrl.startsWith('http://')) &&
          compareVersions(manifest.version, DeviceInfo.getVersion()) > 0
        ) {
          setUpdate(manifest);
          setVisible(true);
        }
      } catch {
        // Update checks are best-effort; offline use must never be blocked.
      } finally {
        if (active) {
          setChecking(false);
        }
      }
    };
    const timer = setTimeout(() => {
      void checkForUpdate();
    }, 2200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  const colors = theme.colors;
  const styles = createStyles(colors);

  const downloadUpdate = async () => {
    if (!update || opening) {
      return;
    }
    setOpening(true);
    setError(false);
    try {
      await Linking.openURL(update.downloadUrl);
      setVisible(false);
    } catch {
      setError(true);
    } finally {
      setOpening(false);
    }
  };

  return (
    <MotionModal
      visible={visible && !!update}
      transparent
      transition="fade"
      statusBarTranslucent
      onRequestClose={() => setVisible(false)}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.iconHalo}>
            <Text style={styles.icon}>✦</Text>
          </View>
          <View style={styles.eyebrowWrap}>
            <Text style={styles.eyebrow}>SORA · UPDATE</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{isRu ? 'НОВАЯ ВЕРСИЯ' : 'NEW VERSION'}</Text>
            </View>
          </View>
          <Text style={styles.title}>{update?.title || (isRu ? 'SoRa стала лучше' : 'SoRa just got better')}</Text>
          <Text style={styles.subtitle}>
            {isRu
              ? `Доступно обновление ${update?.version}. Посмотри, что изменилось.`
              : `Version ${update?.version} is available. See what changed.`}
          </Text>
          <ScrollView
            style={styles.notesScroll}
            contentContainerStyle={styles.notesContent}
            showsVerticalScrollIndicator={false}>
            {(update?.notes || []).map((note, index) => (
              <View key={index} style={styles.noteRow}>
                <View style={styles.bullet} />
                <Text style={styles.note}>{note}</Text>
              </View>
            ))}
          </ScrollView>
          <View style={styles.downloadInfo}>
            <Text style={styles.downloadInfoText}>
              {isRu
                ? 'APK скачивается только после твоего нажатия. Автоматически трафик не расходуется.'
                : 'The APK downloads only after you choose to continue. No background download.'}
            </Text>
          </View>
          {error ? (
            <Text style={styles.error}>
              {isRu
                ? 'Не удалось открыть загрузку. Проверь подключение к интернету.'
                : 'Could not open the download. Check your internet connection.'}
            </Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            onPress={() => void downloadUpdate()}
            disabled={opening}
            style={({pressed}) => [
              styles.primaryButton,
              pressed && styles.pressed,
              opening && styles.disabled,
            ]}>
            {opening ? (
              <ActivityIndicator color={colors.onPrimary || '#fff'} />
            ) : (
              <Text style={styles.primaryButtonText}>{isRu ? 'Скачать обновление ↗' : 'Download update ↗'}</Text>
            )}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => setVisible(false)}
            style={({pressed}) => [styles.cancelButton, pressed && styles.pressed]}>
            <Text style={styles.cancelText}>{isRu ? 'Не сейчас' : 'Not now'}</Text>
          </Pressable>
          <Text style={styles.footer}>{isRu ? 'Твои чаты и настройки останутся на устройстве' : 'Your chats and settings will stay on this device'}</Text>
        </View>
      </View>
    </MotionModal>
  );
};

const createStyles = (colors: any) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(5, 7, 10, 0.72)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 22,
    },
    card: {
      width: '100%',
      maxWidth: 430,
      maxHeight: '88%',
      borderRadius: 28,
      paddingHorizontal: 24,
      paddingTop: 26,
      paddingBottom: 18,
      backgroundColor: colors.surface || colors.background,
      borderWidth: 1,
      borderColor: colors.outlineVariant || 'rgba(255,255,255,0.12)',
      elevation: 24,
    },
    iconHalo: {
      width: 58,
      height: 58,
      borderRadius: 20,
      backgroundColor: colors.primaryContainer || '#34302B',
      alignItems: 'center',
      justifyContent: 'center',
      alignSelf: 'center',
      marginBottom: 18,
    },
    icon: {
      fontSize: 30,
      color: colors.primary || '#D97757',
    },
    eyebrowWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 9,
      marginBottom: 10,
    },
    eyebrow: {
      color: colors.secondary || '#A7A29A',
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 2,
    },
    badge: {
      borderRadius: 7,
      backgroundColor: colors.primaryContainer || '#34302B',
      paddingHorizontal: 8,
      paddingVertical: 4,
    },
    badgeText: {
      fontSize: 9,
      fontWeight: '800',
      letterSpacing: 0.5,
      color: colors.primary || '#D97757',
    },
    title: {
      color: colors.onSurface || '#F5F3EF',
      fontSize: 26,
      lineHeight: 32,
      fontWeight: '700',
      textAlign: 'center',
      letterSpacing: -0.7,
    },
    subtitle: {
      color: colors.onSurfaceVariant || '#A8A49D',
      fontSize: 14,
      lineHeight: 21,
      textAlign: 'center',
      marginTop: 9,
      marginBottom: 20,
    },
    notesScroll: {
      flexGrow: 0,
      maxHeight: 180,
    },
    notesContent: {
      gap: 13,
      paddingVertical: 2,
    },
    noteRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 11,
    },
    bullet: {
      width: 7,
      height: 7,
      borderRadius: 4,
      marginTop: 7,
      backgroundColor: colors.primary || '#D97757',
    },
    note: {
      flex: 1,
      color: colors.onSurface || '#F5F3EF',
      fontSize: 13,
      lineHeight: 20,
    },
    downloadInfo: {
      backgroundColor: colors.surfaceVariant || 'rgba(255,255,255,0.05)',
      borderRadius: 13,
      paddingHorizontal: 13,
      paddingVertical: 11,
      marginTop: 19,
      marginBottom: 16,
    },
    downloadInfoText: {
      color: colors.onSurfaceVariant || '#A8A49D',
      fontSize: 11,
      lineHeight: 17,
      textAlign: 'center',
    },
    error: {
      color: colors.error || '#E57373',
      fontSize: 12,
      textAlign: 'center',
      marginBottom: 10,
    },
    primaryButton: {
      minHeight: 52,
      borderRadius: 16,
      backgroundColor: colors.primary || '#D97757',
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 16,
    },
    primaryButtonText: {
      color: colors.onPrimary || '#fff',
      fontSize: 14,
      fontWeight: '700',
    },
    cancelButton: {
      minHeight: 46,
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: 5,
    },
    cancelText: {
      color: colors.onSurface || '#F5F3EF',
      fontSize: 14,
      fontWeight: '600',
    },
    footer: {
      color: colors.onSurfaceVariant || '#A8A49D',
      fontSize: 10,
      textAlign: 'center',
      marginTop: 5,
    },
    pressed: {
      opacity: 0.78,
      transform: [{scale: 0.99}],
    },
    disabled: {
      opacity: 0.7,
    },
  });
