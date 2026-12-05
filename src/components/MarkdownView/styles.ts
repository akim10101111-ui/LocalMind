import type {MarkdownStyle} from 'react-native-enriched-markdown';

import {Theme} from '../../utils/types';

export type MarkdownVariant = 'body' | 'reasoning';

const blockSpacing = (theme: Theme) => ({
  marginTop: 0,
  marginBottom: theme.spacing.sm,
});

const heading = (fontSize: number, lineHeight: number) => ({
  fontSize,
  lineHeight,
  fontWeight: '700' as const,
  marginTop: 13,
  marginBottom: 6,
});

export const createMarkdownStyle = (
  theme: Theme,
  variant: MarkdownVariant,
): MarkdownStyle => {
  const {colors} = theme;
  const isReasoning = variant === 'reasoning';
  const text = isReasoning ? colors.thinkingBubbleText : colors.text;
  const textBlock = isReasoning
    ? {
        ...theme.typography.bodyS,
        fontWeight: '400',
        color: text,
        lineHeight: 22,
        ...blockSpacing(theme),
      }
    : {
        ...theme.typography.bodyM,
        fontWeight: '400',
        color: text,
        ...blockSpacing(theme),
      };

  return {
    paragraph: textBlock,
    h1: {
      ...heading(25, 33),
      fontFamily: theme.typography.titleL.fontFamily,
      color: text,
    },
    h2: {
      ...heading(22, 30),
      fontFamily: theme.typography.titleL.fontFamily,
      color: text,
    },
    h3: {
      ...heading(19, 27),
      fontFamily: theme.typography.titleM.fontFamily,
      color: text,
    },
    h4: {
      ...heading(17, 25),
      fontFamily: theme.typography.titleM.fontFamily,
      color: text,
    },
    h5: {
      ...heading(16, 24),
      fontFamily: theme.typography.titleS.fontFamily,
      color: text,
    },
    h6: {
      ...heading(15, 23),
      fontFamily: theme.typography.titleS.fontFamily,
      color: text,
    },
    list: {
      ...textBlock,
      marginLeft: 20,
      gapWidth: 9,
      itemSpacing: 5,
      bulletColor: colors.primary,
      markerColor: colors.primary,
    },
    blockquote: {
      ...textBlock,
      borderWidth: 3,
      gapWidth: 10,
      padding: 11,
      borderColor: colors.primary,
      backgroundColor: colors.surfaceContainerHigh,
    },
    codeBlock: {...blockSpacing(theme), padding: theme.spacing.sm},
    link: {color: colors.secondary, underline: true},
    code: {
      ...theme.typography.codeM,
      color: colors.onSurface,
      backgroundColor: colors.surfaceContainerHigh,
      borderColor: colors.outlineVariant,
    },
    strikethrough: {color: text},
    underline: {color: text},
    thematicBreak: {
      color: colors.outlineVariant,
      height: 1,
      marginTop: 16,
      marginBottom: 16,
    },
    table: {
      ...blockSpacing(theme),
      color: text,
      headerBackgroundColor: colors.surfaceContainerHigh,
      headerTextColor: text,
      rowEvenBackgroundColor: colors.surfaceContainerLow,
      rowOddBackgroundColor: 'transparent',
      borderColor: colors.outlineVariant,
      cellPaddingHorizontal: 12,
      cellPaddingVertical: 10,
    },
    taskList: {
      borderColor: colors.primary,
      checkedTextColor: text,
    },
    spoiler: {color: colors.surfaceContainerHigh},
  };
};
