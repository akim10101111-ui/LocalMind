import {View, Alert} from 'react-native';
import React, {useContext, useRef, useState} from 'react';

import {Text, Button, ActivityIndicator} from 'react-native-paper';

import {Sheet} from '../Sheet/Sheet';
import {submitContentReport} from '../../api/feedback';
import {ChevronDownIcon} from '../../assets/icons';
import {useTheme} from '../../hooks';
import {Menu} from '../Menu';
import {createStyles} from './styles';
import {L10nContext} from '../../utils';
import {TextInput} from '..';

interface ContentReportSheetProps {
  isVisible: boolean;
  onClose: () => void;
  reportedContent: string;
  messageId?: string;
}

const REPORT_CATEGORIES = [
  'hate',
  'sexual',
  'selfHarm',
  'violence',
  'other',
] as const;

type ReportCategory = (typeof REPORT_CATEGORIES)[number];

const ChevronDownButtonIcon = ({color}: {color: string}) => (
  <ChevronDownIcon width={16} height={16} stroke={color} />
);

export const ContentReportSheet: React.FC<ContentReportSheetProps> = ({
  isVisible,
  onClose,
  reportedContent,
  messageId,
}) => {
  const l10n = useContext(L10nContext);
  const theme = useTheme();
  const styles = createStyles(theme);

  const [selectedCategory, setSelectedCategory] =
    useState<ReportCategory | null>(null);
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  const [categoryMenuVisible, setCategoryMenuVisible] = useState(false);

  const handleClose = () => {
    if (isSubmittingRef.current || isSubmitting) {
      return;
    }
    setSelectedCategory(null);
    setDescription('');
    setCategoryMenuVisible(false);
    onClose();
  };

  const handleSubmit = async () => {
    if (isSubmittingRef.current) {
      return;
    }
    if (!selectedCategory) {
      Alert.alert(
        l10n.components.contentReportSheet.validation.title,
        l10n.components.contentReportSheet.validation.message,
        [{text: l10n.common.ok}],
      );
      return;
    }
    const content = reportedContent.trim().slice(0, 6000);
    if (!content) {
      Alert.alert(
        l10n.components.contentReportSheet.validation.title,
        l10n.components.contentReportSheet.validation.message,
        [{text: l10n.common.ok}],
      );
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    try {
      await submitContentReport({
        category: selectedCategory,
        description: description.trim().slice(0, 2000),
        reportedContent: content,
        messageId,
        isContentReport: true,
      });
      Alert.alert(
        l10n.components.contentReportSheet.success.title,
        l10n.components.contentReportSheet.success.message,
        [{text: l10n.common.ok, onPress: handleClose}],
      );
    } catch (error) {
      console.error('Content report submission error:', error);
      Alert.alert(
        l10n.components.contentReportSheet.error.title,
        l10n.components.contentReportSheet.error.message,
        [{text: l10n.common.ok}],
      );
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const getCategoryLabel = (category: ReportCategory) =>
    l10n.components.contentReportSheet.categories[category];

  return (
    <Sheet
      title={l10n.components.contentReportSheet.title}
      isVisible={isVisible}
      onClose={handleClose}
      snapPoints={['70%']}>
      <Sheet.ScrollView contentContainerStyle={styles.container}>
        <View style={styles.section}>
          <Text variant="bodyMedium" style={styles.infoNote}>
            {l10n.components.contentReportSheet.privacyNote}
          </Text>
        </View>

        <View style={styles.section}>
          <Text variant="labelMedium" style={styles.label}>
            {l10n.components.contentReportSheet.reportedContentLabel}
          </Text>
          <View style={styles.reportedContent}>
            <Text variant="bodyMedium" style={styles.reportedContentText}>
              {reportedContent.trim().slice(0, 6000)}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text variant="labelMedium" style={styles.label}>
            {l10n.components.contentReportSheet.categoryLabel}
          </Text>
          <Menu
            visible={categoryMenuVisible}
            onDismiss={() => setCategoryMenuVisible(false)}
            anchor={
              <Button
                mode="outlined"
                onPress={() => setCategoryMenuVisible(true)}
                disabled={isSubmitting}
                style={styles.categoryButton}
                contentStyle={styles.categoryButtonContent}
                icon={ChevronDownButtonIcon}>
                {selectedCategory
                  ? getCategoryLabel(selectedCategory)
                  : l10n.components.contentReportSheet.selectCategory}
              </Button>
            }>
            {REPORT_CATEGORIES.map(category => (
              <Menu.Item
                key={category}
                onPress={() => {
                  setSelectedCategory(category);
                  setCategoryMenuVisible(false);
                }}
                label={getCategoryLabel(category)}
              />
            ))}
          </Menu>
        </View>

        <View style={styles.section}>
          <Text variant="labelMedium" style={styles.label}>
            {l10n.components.contentReportSheet.descriptionLabel}
          </Text>
          <TextInput
            multiline
            numberOfLines={4}
            maxLength={2000}
            value={description}
            onChangeText={setDescription}
            placeholder={
              l10n.components.contentReportSheet.descriptionPlaceholder
            }
            accessibilityLabel={l10n.components.contentReportSheet.descriptionLabel}
            style={styles.textInput}
          />
        </View>
      </Sheet.ScrollView>

      <Sheet.Actions>
        <View style={styles.actionsContainer}>
          <Button
            mode="outlined"
            onPress={handleClose}
            disabled={isSubmitting}
            style={styles.button}>
            {l10n.common.cancel}
          </Button>
          <Button
            mode="contained"
            onPress={handleSubmit}
            disabled={isSubmitting || !selectedCategory || !reportedContent.trim()}
            testID="content-report-submit"
            style={styles.button}>
            {isSubmitting ? (
              <ActivityIndicator size="small" color={theme.colors.onPrimary} />
            ) : (
              l10n.components.contentReportSheet.submit
            )}
          </Button>
        </View>
      </Sheet.Actions>
    </Sheet>
  );
};
