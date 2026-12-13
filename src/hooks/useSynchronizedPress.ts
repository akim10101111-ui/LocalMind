import {useCallback, useEffect, useRef} from 'react';
import {Animated, Easing} from 'react-native';
import {useReducedMotion} from 'react-native-reanimated';

import {motion} from '../theme/tokens';

/**
 * A single native-driver scale animation for all app touch targets.
 * Keeping one animated value avoids redundant work on every tap.
 */
export const useSynchronizedPress = () => {
  const scale = useRef(new Animated.Value(1)).current;
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    return () => scale.stopAnimation();
  }, [scale]);

  const animateTo = useCallback(
    (toValue: number, duration: number) => {
      scale.stopAnimation();
      if (reduceMotion) {
        scale.setValue(1);
        return;
      }
      Animated.timing(scale, {
        toValue,
        duration,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    },
    [reduceMotion, scale],
  );

  const onPressIn = useCallback(() => {
    animateTo(motion.press.scale, motion.press.downDuration);
  }, [animateTo]);

  const onPressOut = useCallback(() => {
    animateTo(1, motion.press.upDuration);
  }, [animateTo]);

  return {
    animatedStyle: {transform: [{scale}]},
    onPressIn,
    onPressOut,
  };
};
