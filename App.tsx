import * as React from 'react';
import {
  useWindowDimensions,
  StatusBar,
  StyleSheet,
  View,
  Animated,
  Easing,
  Text,
} from 'react-native';

import {observer} from 'mobx-react';
import {isHydrated} from 'mobx-persist-store';
import {
  DarkTheme as NavigationDarkTheme,
  DefaultTheme as NavigationLightTheme,
  NavigationContainer,
} from '@react-navigation/native';
import {Provider as PaperProvider} from 'react-native-paper';
import {BottomSheetModalProvider} from '@gorhom/bottom-sheet';
import {createDrawerNavigator} from '@react-navigation/drawer';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {KeyboardProvider} from 'react-native-keyboard-controller';
import {
  gestureHandlerRootHOC,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';

import {asrStore, modelStore, serverStore, ttsStore, uiStore} from './src/store';
import {initializeSoRa} from './src/services/soRa';
import {useTheme} from './src/hooks';
import {useDeepLinking} from './src/hooks/useDeepLinking';
import {useNavigationBarAppearance} from './src/hooks/useNavigationBarAppearance';
import {Theme} from './src/utils/types';
import {motion} from './src/theme/tokens';
import {OndrixLogo} from './src/assets/icons';

import {l10n, initLocale} from './src/locales';
import {AppErrorBoundary} from './src/components/AppErrorBoundary';
import {L10nContext} from './src/utils';
import {ROUTES} from './src/utils/navigationConstants';

import {
  SidebarContent,
  HeaderLeft,
  AppWithMigration,
  TTSSetupSheet,
  DownloadOverlay,
  HubRunSheetHost,
} from './src/components';
import {
  AutomationBridge,
  BenchmarkRunnerScreen,
} from './src/__automation__';
import {ChatScreen} from './src/screens/ChatScreen/ChatScreen';
import {AppLockOverlay} from './src/components/AppLockOverlay';
import {AppUpdatePrompt} from './src/components/AppUpdatePrompt';
import {SettingsScreen} from './src/screens/SettingsScreen/SettingsScreen';
import {AboutScreen} from './src/screens/AboutScreen/AboutScreen';
import {DevToolsScreen} from './src/screens/DevToolsScreen/DevToolsScreen';
import {OnboardingStack} from './src/screens/OnboardingScreens/OnboardingStack';
import {QwenSectionScreen} from './src/screens/QwenSectionScreen/QwenSectionScreen';
import {QwenProjectsScreen} from './src/screens/QwenProjectsScreen/QwenProjectsScreen';
import {QwenToolScreen} from './src/screens/QwenToolScreen/QwenToolScreen';
import {QwenVoiceScreen} from './src/screens/QwenVoiceScreen/QwenVoiceScreen';
import {QwenMemoryScreen} from './src/screens/QwenMemoryScreen/QwenMemoryScreen';

// Check if app is in debug mode
const isDebugMode = __DEV__;

const Drawer = createDrawerNavigator();


// Component that handles deep linking - must be inside NavigationContainer
const DeepLinkHandler = () => {
  useDeepLinking();
  return null;
};

// Branches between the OnboardingStack (first-launch flow) and the main
// Drawer.Navigator. Both children mount under the same provider tree —
// switching does NOT remount providers above this point.
//
// The hydration check is belt-and-suspenders. AppWithMigrationWrapper
// already gates render on `isHydrated(uiStore)`, but reading the same
// observable here keeps the contract local and survives refactors of the
// outer gate.
type SwitchPointProps = {drawer: React.ReactNode};
const SwitchPoint: React.FC<SwitchPointProps> = observer(({drawer}) => {
  const isReady = isHydrated(uiStore) && isHydrated(modelStore);
  const onboarded = uiStore.hasCompletedOnboarding;
  const serverHydrated = serverStore.isHydrated;

  // Connect the single SoRa cloud model after persisted server settings hydrate.
  // No local GGUF model is registered or downloaded during startup.
  React.useEffect(() => {
    if (isReady && onboarded && serverHydrated) {
      initializeSoRa().catch(error => {
        console.warn('[SoRa] Cloud initialization failed:', error);
      });
    }
  }, [isReady, onboarded, serverHydrated]);

  if (!isHydrated(uiStore)) {
    return null;
  }
  if (!onboarded) {
    return <OnboardingStack />;
  }
  return <>{drawer}</>;
});

const App = observer(() => {
  const theme = useTheme();
  const navigationTheme = React.useMemo(() => {
    const base = theme.dark ? NavigationDarkTheme : NavigationLightTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: theme.colors.primary,
        background: theme.colors.background,
        card: theme.colors.surface,
        text: theme.colors.onSurface,
        border: theme.colors.outlineVariant,
        notification: theme.colors.primary,
      },
    };
  }, [theme]);
  const {width: screenWidth} = useWindowDimensions();
  const drawerWidth = Math.max(240, Math.min(360, Math.round(screenWidth * 0.82)));
  const themeTransitionOpacity = React.useRef(new Animated.Value(1)).current;
  const previousThemeMode = React.useRef(theme.dark);

  React.useEffect(() => {
    if (previousThemeMode.current === theme.dark) {
      return;
    }
    previousThemeMode.current = theme.dark;
    themeTransitionOpacity.setValue(motion.entrance.fromOpacity);
    const transition = Animated.timing(themeTransitionOpacity, {
      toValue: motion.entrance.toOpacity,
      duration: motion.duration.standard,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    transition.start();
    return () => transition.stop();
  }, [theme.dark, themeTransitionOpacity]);

  useNavigationBarAppearance();
  const styles = createStyles(theme);
  const currentL10n = l10n[uiStore.language];

  // Initialize locale with the current language
  React.useEffect(() => {
    initLocale(uiStore.language);
  }, []);

  // Initialize TTS store (memory gate + AppState/session listeners).
  // Fire-and-forget: `init()` is idempotent and swallows its own errors.
  React.useEffect(() => {
    ttsStore.init().catch(() => {
      // init() swallows its own errors; catch to satisfy no-floating-promises.
    });
    asrStore.init().catch(() => {
      // init() swallows its own errors; catch to satisfy no-floating-promises.
    });
  }, []);

  return (
    <AppErrorBoundary language={uiStore.language}>
      <GestureHandlerRootView style={styles.root}>
      <Animated.View
        style={[
          styles.appTransitionSurface,
          {
            opacity: themeTransitionOpacity,
            backgroundColor: theme.colors.background,
          },
        ]}>
      <StatusBar barStyle={theme.dark ? 'light-content' : 'dark-content'} />
      {__E2E__ ? <AutomationBridge /> : null}
      <SafeAreaProvider>
        <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
          <PaperProvider theme={theme}>
            <L10nContext.Provider value={currentL10n}>
              <NavigationContainer theme={navigationTheme}>
                <DeepLinkHandler />
                <BottomSheetModalProvider>
                  <SwitchPoint
                    drawer={
                      <Drawer.Navigator
                        screenOptions={{
                          headerLeft: () => <HeaderLeft />,
                          headerLeftContainerStyle: {
                            width: 64,
                            justifyContent: 'center',
                            alignItems: 'center',
                            paddingLeft: 0,
                          },
                          drawerType: 'front',
                          overlayColor: theme.dark
                            ? 'rgba(0, 0, 0, 0.44)'
                            : 'rgba(20, 18, 14, 0.24)',
                          swipeEdgeWidth: 32,
                          drawerStyle: {
                            width: drawerWidth,
                            backgroundColor: theme.colors.background,
                            borderRightWidth: StyleSheet.hairlineWidth,
                            borderRightColor: theme.colors.outlineVariant,
                            elevation: 0,
                            shadowColor: 'transparent',
                            shadowOpacity: 0,
                            shadowRadius: 0,
                            shadowOffset: {width: 0, height: 0},
                          },
                          headerStyle: {
                            backgroundColor: theme.colors.background,
                          },
                          headerTintColor: theme.colors.onBackground,
                          headerTitleStyle: styles.headerTitle,
                        }}
                        drawerContent={props => (
                          <SidebarContent {...props} />
                        )}>
                        <Drawer.Screen
                          name={ROUTES.CHAT}
                          component={gestureHandlerRootHOC(ChatScreen)}
                          options={{headerShown: false}}
                        />
                        <Drawer.Screen
                          name={ROUTES.SETTINGS}
                          component={gestureHandlerRootHOC(SettingsScreen)}
                          options={{
                            headerStyle: styles.headerWithoutDivider,
                            title: currentL10n.screenTitles.settings,
                          }}
                        />
                        <Drawer.Screen
                          name={ROUTES.APP_INFO}
                          component={gestureHandlerRootHOC(AboutScreen)}
                          options={{
                            headerStyle: styles.headerWithoutDivider,
                            title: currentL10n.screenTitles.appInfo,
                          }}
                        />
                        <Drawer.Screen name={ROUTES.CREATE} component={gestureHandlerRootHOC(QwenSectionScreen)} options={{headerShown: false, drawerItemStyle: {display: 'none'}}} />
                        <Drawer.Screen name={ROUTES.PULSE} component={gestureHandlerRootHOC(QwenSectionScreen)} options={{headerShown: false, drawerItemStyle: {display: 'none'}}} />
                        <Drawer.Screen name={ROUTES.COMMUNITY} component={gestureHandlerRootHOC(QwenSectionScreen)} options={{headerShown: false, drawerItemStyle: {display: 'none'}}} />
                        <Drawer.Screen name={ROUTES.LIBRARY} component={gestureHandlerRootHOC(QwenSectionScreen)} options={{headerShown: false, drawerItemStyle: {display: 'none'}}} />
                        <Drawer.Screen name={ROUTES.PROJECTS} component={gestureHandlerRootHOC(QwenProjectsScreen)} options={{headerShown: false, drawerItemStyle: {display: 'none'}}} />
                        <Drawer.Screen name={ROUTES.TOOL} component={gestureHandlerRootHOC(QwenToolScreen)} options={{headerShown: false, drawerItemStyle: {display: 'none'}}} />
                        <Drawer.Screen name={ROUTES.VOICE} component={gestureHandlerRootHOC(QwenVoiceScreen)} options={{headerShown: false, drawerItemStyle: {display: 'none'}}} />
                        <Drawer.Screen name={ROUTES.MEMORY} component={gestureHandlerRootHOC(QwenMemoryScreen)} options={{headerShown: false, drawerItemStyle: {display: 'none'}}} />
                        {isDebugMode && (
                          <Drawer.Screen
                            name={ROUTES.DEV_TOOLS}
                            component={gestureHandlerRootHOC(DevToolsScreen)}
                            options={{
                              headerStyle: styles.headerWithoutDivider,
                              title: 'Dev Tools',
                            }}
                          />
                        )}
                        {/* E2E-only benchmark screen; hidden from the drawer. */}
                        {__E2E__ && (
                          <Drawer.Screen
                            name={ROUTES.BENCHMARK_RUNNER}
                            component={gestureHandlerRootHOC(
                              BenchmarkRunnerScreen,
                            )}
                            options={{
                              headerStyle: styles.headerWithoutDivider,
                              title: 'Benchmark Runner',
                              drawerItemStyle: {display: 'none'},
                            }}
                          />
                        )}
                      </Drawer.Navigator>
                    }
                  />
                  <TTSSetupSheet />
                  <DownloadOverlay />
                  <HubRunSheetHost />
                </BottomSheetModalProvider>
              </NavigationContainer>
            </L10nContext.Provider>
            <AppLockOverlay />
            <AppUpdatePrompt />
          </PaperProvider>
        </KeyboardProvider>
      </SafeAreaProvider>
      </Animated.View>
      </GestureHandlerRootView>
    </AppErrorBoundary>
  );
});

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    root: {
      flex: 1,
    },
    appTransitionSurface: {
      flex: 1,
    },
    headerWithoutDivider: {
      elevation: 0,
      shadowOpacity: 0,
      borderBottomWidth: 0,
      backgroundColor: theme.colors.background,
    },
    headerTitle: {
      ...theme.fonts.titleSmall,
    },
  });

// Neutral background-only hold, rendered until mobx-persist-store has
// loaded UIStore from AsyncStorage. It is a single full-screen View whose
// only meaningful property is backgroundColor, resolved from the system
// color scheme. Deliberately carries NO branding, NO Text, NO
// SafeAreaProvider, NO insets, and NO spinner: a flat colored View has
// nothing to match against either native launch surface (iOS has a branded
// storyboard, Android has no native launch screen), so it cannot diverge
// from native on any axis and reads simply as "app launching".
const splashStyles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000000',
  },
  title: {
    marginTop: 18,
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
});

const HydrationHold = () => (
  <View testID="hydration-splash" style={splashStyles.root}>
    <OndrixLogo width={112} height={112} accessibilityLabel="Ondrix" accessibilityRole="image" />
    <Text style={splashStyles.title}>Ondrix</Text>
  </View>
);

// Wrap the App component with AppWithMigration to show migration UI when
// needed. Gates the first render of any theme-consuming subtree on
// mobx-persist-store hydration so persisted `language` and `colorScheme`
// are observed on first paint.
//
// The gate must wrap App itself (App calls useTheme() BEFORE <PaperProvider>
// mounts), so AppWithMigrationWrapper — which sits above App and has no
// theme dependency — is the chosen host. While unhydrated it renders the
// neutral background-only hold above.
const AppWithMigrationWrapper = observer(() => {
  if (!isHydrated(uiStore)) {
    return <HydrationHold />;
  }
  return (
    <AppWithMigration>
      <App />
    </AppWithMigration>
  );
});

export default AppWithMigrationWrapper;
