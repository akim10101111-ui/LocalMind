import React, {useEffect, useRef} from 'react';
import {Animated, Easing, StyleSheet} from 'react-native';
import {observer} from 'mobx-react';

import {OndrixLogo} from '../../assets/icons';
import {motion} from '../../theme/tokens';
import {OnboardingScaffold} from './components/OnboardingScaffold';
import {OnboardingBottomBar} from './components/OnboardingBottomBar';
import {OnboardingContent} from './components/OnboardingContent';
import {ItalicAccentTitle} from './components/ItalicAccentTitle';
import {HighlightText} from './components/HighlightText';
import {useOnboardingHandlers} from './useOnboardingHandlers';

export const Onboarding1Screen: React.FC = observer(() => {
  const {l10n, next} = useOnboardingHandlers(1);
  const t = l10n.onboarding;
  const entrance = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(entrance, {
      toValue: 1,
      duration: motion.surface.enter,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [entrance]);

  return (
    <OnboardingScaffold
      step={1}
      illustration={
        <Animated.View
          style={[
            brandStyles.hero,
            {
              opacity: entrance,
              transform: [
                {
                  scale: entrance.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.88, 1],
                  }),
                },
              ],
            },
          ]}>
          <OndrixLogo
            width={88}
            height={88}
            accessibilityLabel="Ondrix"
            accessibilityRole="image"
          />
        </Animated.View>
      }
      content={
        <OnboardingContent
          eyebrow={t.screen1.eyebrow}
          title={
            <ItalicAccentTitle
              title={t.screen1.title}
              accent={t.screen1.titleAccent}
            />
          }
          body={<HighlightText body={t.screen1.body} phrases={[]} />}
        />
      }
      bottomBar={
        <OnboardingBottomBar
          primaryLabel={t.screen1.cta}
          onPrimary={next}
          showBack={false}
          backAccessibilityLabel={t.back}
        />
      }
    />
  );
});

const brandStyles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 16,
    paddingBottom: 8,
  },
});
