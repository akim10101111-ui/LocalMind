import type {MarkdownStyle} from 'react-native-enriched-markdown';

import {Theme} from '../../utils/types';

export type MarkdownVariant = 'body' | 'reasoning';

const BLOCK_GAP = 10;
const blockSpacing = {marginTop: 0, marginBottom: BLOCK_GAP};

const heading = (fontSize: number, lineHeight: number) => ({
  fontSize,
  lineHeight,
  fontWeight: '700' as const,
  marginTop: 10,
  marginBottom: 5,
});

export const createMarkdownStyle = (
  theme: Theme,
  variant: MarkdownVariant,
): MarkdownStyle => {
  const {colors} = theme;
  const isReasoning = variant === 'reasoning';
  const text = isReasoning ? colors.thinkingBubbleText : colors.text;
  const textBlock = isReasoning
    ? {color: text, fontSize: 14, lineHeight: 21, ...blockSpacing}
    : {color: text, fontSize: 16, lineHeight: 24, ...blockSpacing};

  return {
    paragraph: textBlock,
    h1: {...heading(24, 31), color: text},
    h2: {...heading(21, 28), color: text},
    h3: {...heading(19, 26), color: text},
    h4: {...heading(17, 24), color: text},
    h5: {...heading(16, 23), color: text},
    h6: {...heading(15, 22), color: text},
    list: {
      ...textBlock,
      marginLeft: 18,
      gapWidth: 8,
      itemSpacing: 3,
      bulletColor: colors.primary,
      markerColor: colors.primary,
    },
    blockquote: {
      ...textBlock,
      borderWidth: 3,
      gapWidth: 9,
      padding: 8,
      borderColor: colors.primary,
      backgroundColor: colors.surfaceContainerHigh,
    },
    codeBlock: {...blockSpacing, padding: 12},
    link: {color: colors.secondary, underline: true},
    code: {
      color: colors.onSurface,
      backgroundColor: colors.surfaceContainerHigh,
      borderColor: colors.outlineVariant,
    },
    strikethrough: {color: text},
    underline: {color: text},
    thematicBreak: {
      color: colors.outlineVariant,
      height: 1,
      marginTop: 14,
      marginBottom: 14,
    },
    table: {
      ...blockSpacing,
      color: text,
      headerBackgroundColor: colors.surfaceContainerHigh,
      headerTextColor: text,
      rowEvenBackgroundColor: colors.surfaceContainerLow,
      rowOddBackgroundColor: 'transparent',
      borderColor: colors.outlineVariant,
      cellPaddingHorizontal: 10,
      cellPaddingVertical: 8,
    },
    taskList: {
      borderColor: colors.primary,
      checkedTextColor: text,
    },
    spoiler: {color: colors.surfaceContainerHigh},
  };
};
