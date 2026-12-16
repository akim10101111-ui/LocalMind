import React, {useMemo, useState} from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {Icon} from 'react-native-paper';
import {WebView} from 'react-native-webview';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';

import {useTheme} from '../../hooks';
import {uiStore} from '../../store';
import {MotionTouchableOpacity} from '../ui/primitives/MotionTouchableOpacity';

export interface WebsiteProjectFile {
  path: string;
  content: string;
}

export interface WebsiteProjectResult {
  type: 'project';
  title: string;
  entryFile: string;
  files: WebsiteProjectFile[];
  html: string;
  summary: string;
}

interface WebsiteProjectBubbleProps {
  result: WebsiteProjectResult;
}

const fileIcon = (path: string): string => {
  const extension = path.split('.').pop()?.toLowerCase();
  if (extension === 'css') return 'file-code-outline';
  if (extension === 'js' || extension === 'ts') return 'language-javascript';
  if (extension === 'json') return 'code-json';
  if (extension === 'svg' || extension === 'png' || extension === 'jpg') {
    return 'file-image-outline';
  }
  return 'file-document-outline';
};

export const WebsiteProjectBubble: React.FC<WebsiteProjectBubbleProps> = ({
  result,
}) => {
  const theme = useTheme();
  const isRu = uiStore.language === 'ru';
  const [previewVisible, setPreviewVisible] = useState(false);
  const [filesVisible, setFilesVisible] = useState(true);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const styles = useMemo(
    () =>
      createStyles({
        background: theme.colors.surface,
        panel: theme.colors.surfaceVariant,
        text: theme.colors.onSurface,
        secondary: theme.colors.onSurfaceVariant,
        border: theme.colors.outlineVariant,
        accent: theme.colors.primary,
      }),
    [theme],
  );
  const currentFile = result.files.find(file => file.path === selectedFile);

  return (
    <View style={styles.container} testID="website-project-bubble">
      <View style={styles.header}>
        <View style={styles.projectMark}>
          <Icon source="web" size={20} color={theme.colors.onSurface} />
        </View>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>
            {isRu ? 'ПРОЕКТ СОЗДАН' : 'PROJECT CREATED'}
          </Text>
          <Text style={styles.title} numberOfLines={1}>
            {result.title}
          </Text>
          <Text style={styles.meta}>
            {result.files.length} {isRu ? 'файлов' : 'files'} · {result.entryFile}
          </Text>
        </View>
        <MotionTouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={isRu ? 'Показать файлы' : 'Show project files'}
          onPress={() => setFilesVisible(value => !value)}
          style={styles.collapseButton}
          testID="website-project-files-toggle">
          <Icon
            source={filesVisible ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={theme.colors.onSurfaceVariant}
          />
        </MotionTouchableOpacity>
      </View>

      {filesVisible ? (
        <View style={styles.filePanel}>
          <View style={styles.fileList}>
            {result.files.map(file => {
              const selected = selectedFile === file.path;
              return (
                <MotionTouchableOpacity
                  key={file.path}
                  onPress={() =>
                    setSelectedFile(selected ? null : file.path)
                  }
                  accessibilityRole="button"
                  accessibilityLabel={
                    isRu ? `Открыть файл ${file.path}` : `Open file ${file.path}`
                  }
                  style={[
                    styles.fileRow,
                    selected && styles.fileRowSelected,
                  ]}
                  testID={`website-project-file-${file.path.replace(/[^a-zA-Z0-9]/g, '-')}`}>
                  <Icon
                    source={fileIcon(file.path)}
                    size={17}
                    color={selected ? theme.colors.onSurface : theme.colors.onSurfaceVariant}
                  />
                  <Text
                    style={[
                      styles.fileName,
                      selected && styles.fileNameSelected,
                    ]}
                    numberOfLines={1}>
                    {file.path}
                  </Text>
                  <Text style={styles.fileSize}>
                    {file.content.length.toLocaleString()} {isRu ? 'симв.' : 'chars'}
                  </Text>
                </MotionTouchableOpacity>
              );
            })}
          </View>
          {currentFile ? (
            <View style={styles.codePreview} testID="website-project-file-content">
              <Text style={styles.codePath}>{currentFile.path}</Text>
              <ScrollView
                nestedScrollEnabled
                style={styles.codeScroll}
                showsVerticalScrollIndicator>
                <Text selectable style={styles.codeText}>
                  {currentFile.content}
                </Text>
              </ScrollView>
            </View>
          ) : null}
        </View>
      ) : null}

      <MotionTouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={isRu ? 'Предпросмотр сайта' : 'Preview website'}
        onPress={() => setPreviewVisible(true)}
        style={styles.previewButton}
        testID="website-project-preview">
        <Icon source="eye-outline" size={19} color={theme.colors.onPrimary} />
        <Text style={styles.previewButtonText}>
          {isRu ? 'Предпросмотр сайта' : 'Preview website'}
        </Text>
        <Icon source="arrow-up-right" size={18} color={theme.colors.onPrimary} />
      </MotionTouchableOpacity>

      <Modal
        visible={previewVisible}
        animationType="slide"
        onRequestClose={() => setPreviewVisible(false)}
        supportedOrientations={['portrait', 'portrait-upside-down', 'landscape']}
        testID="website-project-preview-modal">
        <SafeAreaProvider>
          <SafeAreaView style={styles.modalRoot} edges={['top', 'bottom', 'left', 'right']}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeading}>
                <Text style={styles.modalEyebrow}>
                  {isRu ? 'ПРЕДПРОСМОТР САЙТА' : 'WEBSITE PREVIEW'}
                </Text>
                <Text style={styles.modalTitle} numberOfLines={1}>
                  {result.title}
                </Text>
              </View>
              <MotionTouchableOpacity
                onPress={() => setPreviewVisible(false)}
                accessibilityRole="button"
                accessibilityLabel={isRu ? 'Закрыть предпросмотр' : 'Close preview'}
                style={styles.modalClose}
                testID="website-project-preview-close">
                <Icon source="close" size={22} color={theme.colors.onSurface} />
              </MotionTouchableOpacity>
            </View>
            <WebView
              source={{html: result.html, baseUrl: 'about:blank'}}
              javaScriptEnabled
              domStorageEnabled={false}
              originWhitelist={['about:blank']}
              onShouldStartLoadWithRequest={request =>
                request.url === 'about:blank'
              }
              style={styles.webView}
              testID="website-project-webview"
            />
          </SafeAreaView>
        </SafeAreaProvider>
      </Modal>
    </View>
  );
};

const createStyles = (colors: {
  background: string;
  panel: string;
  text: string;
  secondary: string;
  border: string;
  accent: string;
}) =>
  StyleSheet.create({
    container: {
      marginHorizontal: 12,
      marginVertical: 8,
      borderRadius: 18,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      backgroundColor: colors.background,
      overflow: 'hidden',
    },
    header: {
      minHeight: 82,
      paddingHorizontal: 14,
      paddingVertical: 12,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
    },
    projectMark: {
      width: 42,
      height: 42,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.panel,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
    },
    headerCopy: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    eyebrow: {
      color: colors.secondary,
      fontSize: 9,
      fontWeight: '800',
      letterSpacing: 1.1,
    },
    title: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '700',
    },
    meta: {
      color: colors.secondary,
      fontSize: 11,
    },
    collapseButton: {
      width: 34,
      height: 34,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.panel,
    },
    filePanel: {
      paddingHorizontal: 10,
      paddingBottom: 10,
    },
    fileList: {
      borderRadius: 13,
      backgroundColor: colors.panel,
      padding: 5,
      gap: 2,
    },
    fileRow: {
      minHeight: 38,
      paddingHorizontal: 8,
      borderRadius: 9,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    fileRowSelected: {
      backgroundColor: colors.background,
    },
    fileName: {
      flex: 1,
      minWidth: 0,
      color: colors.secondary,
      fontSize: 12,
      fontWeight: '500',
    },
    fileNameSelected: {
      color: colors.text,
    },
    fileSize: {
      color: colors.secondary,
      fontSize: 9,
    },
    codePreview: {
      marginTop: 8,
      borderRadius: 13,
      overflow: 'hidden',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      backgroundColor: '#17191D',
    },
    codePath: {
      color: '#D5D8DE',
      paddingHorizontal: 11,
      paddingVertical: 8,
      fontSize: 11,
      fontWeight: '700',
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: '#373B43',
    },
    codeScroll: {
      maxHeight: 190,
    },
    codeText: {
      padding: 11,
      color: '#D5D8DE',
      fontFamily: 'monospace',
      fontSize: 10,
      lineHeight: 15,
    },
    previewButton: {
      minHeight: 48,
      marginHorizontal: 10,
      marginBottom: 10,
      borderRadius: 14,
      backgroundColor: colors.accent,
      paddingHorizontal: 14,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 9,
    },
    previewButtonText: {
      flex: 1,
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '700',
      textAlign: 'center',
    },
    modalRoot: {
      flex: 1,
      backgroundColor: colors.background,
    },
    modalHeader: {
      minHeight: 66,
      paddingHorizontal: 16,
      paddingVertical: 10,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: colors.panel,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    modalHeading: {
      flex: 1,
      gap: 3,
    },
    modalEyebrow: {
      color: colors.secondary,
      fontSize: 9,
      fontWeight: '800',
      letterSpacing: 1,
    },
    modalTitle: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '700',
    },
    modalClose: {
      width: 42,
      height: 42,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    webView: {
      flex: 1,
      backgroundColor: colors.background,
    },
  });
