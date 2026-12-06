import {useCallback, useRef} from 'react';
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
  const reduceMotion = useReducedMotion();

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
    scale,
    animatedStyle: {transform: [{scale}]},
    onPressIn,
    onPressOut,
  };
};
