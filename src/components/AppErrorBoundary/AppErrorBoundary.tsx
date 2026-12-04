import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';

type Props = {
  children: React.ReactNode;
  language?: string;
};

type State = {hasError: boolean};

/**
 * Contains unexpected React render/lifecycle errors so a broken screen does
 * not leave the whole app blank. Event-handler and network failures still need
 * to be handled at their call sites.
 */
export class AppErrorBoundary extends React.Component<Props, State> {
  state: State = {hasError: false};

  static getDerivedStateFromError(): State {
    return {hasError: true};
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // Diagnostic data stays on-device; user messages are never uploaded.
    console.error('[SoRa] UI render error:', error, info.componentStack);
  }

  private retry = () => this.setState({hasError: false});

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isRu = this.props.language === 'ru';
    return (
      <View style={styles.root} accessibilityLiveRegion="polite">
        <View style={styles.card}>
          <View style={styles.mark}>
            <Text style={styles.markText}>!</Text>
          </View>
          <Text style={styles.brand}>SoRa</Text>
          <Text style={styles.title}>
            {isRu ? 'Не удалось открыть экран' : 'This screen could not be opened'}
          </Text>
          <Text style={styles.description}>
            {isRu
              ? 'Возникла ошибка интерфейса. Попробуй открыть его ещё раз. История чатов не удаляется.'
              : 'The interface encountered an error. Try opening it again. Your chat history is not deleted.'}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isRu ? 'Попробовать снова' : 'Try again'}
            onPress={this.retry}
            style={({pressed}) => [
              styles.button,
              pressed && styles.buttonPressed,
            ]}>
            <Text style={styles.buttonText}>
              {isRu ? 'Попробовать снова' : 'Try again'}
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 32,
    backgroundColor: '#08090B',
  },
  card: {
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 24,
    borderRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#34302E',
    backgroundColor: '#151515',
  },
  mark: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    backgroundColor: '#3A241D',
  },
  markText: {
    color: '#E97649',
    fontSize: 22,
    fontWeight: '700',
  },
  brand: {
    marginBottom: 12,
    color: '#E97649',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  title: {
    color: '#F6F2F0',
    fontSize: 19,
    fontWeight: '700',
    textAlign: 'center',
  },
  description: {
    marginTop: 10,
    color: '#B8B0AC',
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  button: {
    minHeight: 46,
    minWidth: 172,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
    paddingHorizontal: 20,
    borderRadius: 23,
    backgroundColor: '#E97649',
  },
  buttonPressed: {
    opacity: 0.84,
    transform: [{scale: 0.98}],
  },
  buttonText: {
    color: '#21130E',
    fontSize: 14,
    fontWeight: '700',
  },
});
