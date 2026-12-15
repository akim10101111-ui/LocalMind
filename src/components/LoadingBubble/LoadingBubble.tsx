import {View, Animated, Easing} from 'react-native';
import React, {useEffect, useRef} from 'react';

import {useTheme} from '../../hooks';
import {Theme} from '../../utils/types';

import {styles} from './styles';

interface LoadingDotProps {
  delay: number;
}

const LoadingDot: React.FC<LoadingDotProps> = ({delay}) => {
  const opacity = useRef(new Animated.Value(0.25)).current;
  const scale = useRef(new Animated.Value(0.72)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(opacity, {
            toValue: 1,
            duration: 360,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(scale, {
            toValue: 1.35,
            duration: 360,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(opacity, {
            toValue: 0.25,
            duration: 360,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(scale, {
            toValue: 0.72,
            duration: 360,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
        Animated.delay(360 - delay),
      ]),
    );

    animation.start();
    return () => animation.stop();
  }, [delay, opacity, scale]);

  return (
    <Animated.View
      style={[
        styles.logoDot,
        {opacity, transform: [{scale}]},
      ]}
    />
  );
};

const OndrixThinkingMark: React.FC<{theme: Theme}> = ({theme}) => (
  <View
    accessible
    accessibilityRole="image"
    accessibilityLabel="Ondrix is thinking"
    style={styles.thinkingMark}>
    <View style={styles.logoBars}>
      <View
        style={[
          styles.logoBar,
          styles.logoBarShort,
          {backgroundColor: theme.colors.onSurface},
        ]}
      />
      <View
        style={[
          styles.logoBar,
          styles.logoBarTall,
          {backgroundColor: theme.colors.onSurface},
        ]}
      />
      <View
        style={[
          styles.logoBar,
          styles.logoBarShort,
          {backgroundColor: theme.colors.onSurface},
        ]}
      />
    </View>
    <View style={styles.logoDotRow}>
      <LoadingDot delay={0} />
      <LoadingDot delay={180} />
      <LoadingDot delay={360} />
    </View>
  </View>
);

export const LoadingBubble: React.FC = () => {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.container,
        {backgroundColor: theme.colors.surfaceVariant},
      ]}>
      <OndrixThinkingMark theme={theme} />
    </View>
  );
};
