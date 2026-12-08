import {useCallback, useEffect, useRef} from 'react';
import {Animated, Easing} from 'react-native';
import {useReducedMotion} from 'react-native-reanimated';

import {motion} from '../theme/tokens';

/**
 * One press contract for native controls: quick, restrained press-in and a
 * release that lasts as long as a surface entrance. The native driver keeps
 * this responsive while the JS thread is busy with navigation or menu state.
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
        if (progressTarget === 0) {
          onFinished?.();
        }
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
        if (finished && progressTarget === 0) {
          onFinished?.();
        }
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
