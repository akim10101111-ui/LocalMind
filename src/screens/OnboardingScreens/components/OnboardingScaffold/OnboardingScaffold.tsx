import React from 'react';
import {ScrollView, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';

import {useTheme} from '../../../../hooks';
import {createStyles} from './styles';

export type OnboardingScaffoldProps = {
  /** 1-based screen index used for the testID. */
  step: 1 | 2 | 3 | 4 | 5 | 6;
  /** Top-left slot — screen-5 in-header Back chevron (only consumer). */
  topLeft?: React.ReactNode;
  /** Hero visual block rendered between the header band and content. */
  illustration?: React.ReactNode;
  /** Eyebrow, title, body and optional step content. */
  content: React.ReactNode;
  /** Bottom bar (Back + primary). Null on screen 5. */
  bottomBar?: React.ReactNode;
  /** Centered layout for screens 1–4, top-anchored layout for screens 5–6. */
  layout?: 'centered' | 'top';
};

/**
 * Responsive first-run scaffold. The content can scroll on compact displays
 * and with larger accessibility font sizes instead of being clipped above
 * the persistent action bar.
 */
export const OnboardingScaffold: React.FC<OnboardingScaffoldProps> = ({
  step,
  topLeft,
  illustration,
  content,
  bottomBar,
  layout = 'centered',
}) => {
  const theme = useTheme();
  const styles = createStyles(theme);
  return (
    <SafeAreaView
      testID={`onboarding-screen-${step}`}
      style={styles.root}
      edges={['top', 'bottom']}>
      <ScrollView
        style={styles.bodyScroll}
        contentContainerStyle={[
          styles.body,
          layout === 'centered' ? styles.bodyCentered : styles.bodyTop,
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        {topLeft ? <View style={styles.topLeftSlot}>{topLeft}</View> : null}
        {illustration}
        {content}
      </ScrollView>
      {bottomBar ? <View style={styles.bottom}>{bottomBar}</View> : null}
    </SafeAreaView>
  );
};
