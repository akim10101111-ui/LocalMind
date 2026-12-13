import {useCallback, useEffect, useRef} from 'react';
import {Animated, Easing} from 'react-native';
import {useReducedMotion} from 'react-native-reanimated';

import {motion} from '../theme/tokens';

/**
 * Shared native-driver feedback for touchable and design-system pressable
 * controls. The scale and state-layer opacity stay in sync on the UI thread.
 */
export const useSynchronizedPress = () => {
  const scale = useRef(new Animated.Value(1)).current;
  const pressProgress = useRef(new Animated.Value(0)).current;
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    return () => {
      scale.stopAnimation();
      pressProgress.stopAnimation();
    };
  }, [pressProgress, scale]);

  const animateTo = useCallback(
    (toValue: number, duration: number, onFinished?: () => void) => {
      const progressTarget = toValue === motion.press.scale ? 1 : 0;
      scale.stopAnimation();
      pressProgress.stopAnimation();

      if (reduceMotion) {
        scale.setValue(1);
        pressProgress.setValue(progressTarget);
        if (progressTarget === 0) onFinished?.();
        return;
      }

      const easing = Easing.out(Easing.cubic);
      Animated.parallel([
        Animated.timing(scale, {
          toValue,
          duration,
          easing,
          useNativeDriver: true,
        }),
        Animated.timing(pressProgress, {
          toValue: progressTarget,
          duration,
          easing,
          useNativeDriver: true,
        }),
      ]).start(({finished}) => {
        if (finished && progressTarget === 0) onFinished?.();
      });
    },
    [pressProgress, reduceMotion, scale],
  );

  const onPressIn = useCallback(() => {
    animateTo(motion.press.scale, motion.press.downDuration);
  }, [animateTo]);

  const onPressOut = useCallback(
    (onFinished?: () => void) => {
      animateTo(1, motion.press.upDuration, onFinished);
    },
    [animateTo],
  );

  return {
    scale,
    pressProgress,
    animatedStyle: {transform: [{scale}]},
    onPressIn,
    onPressOut,
  };
};
