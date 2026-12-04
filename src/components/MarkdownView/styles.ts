import type {MarkdownStyle} from 'react-native-enriched-markdown';

import {Theme} from '../../utils/types';

export type MarkdownVariant = 'body' | 'reasoning';

const BLOCK_GAP = 12;
const blockSpacing = {marginTop: 0, marginBottom: BLOCK_GAP};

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
    ? {color: text, fontSize: 14, lineHeight: 22, ...blockSpacing}
    : {color: text, fontSize: 16, lineHeight: 25, ...blockSpacing};

  return {
    paragraph: textBlock,
    h1: {...heading(25, 33), color: text},
    h2: {...heading(22, 30), color: text},
    h3: {...heading(19, 27), color: text},
    h4: {...heading(17, 25), color: text},
    h5: {...heading(16, 24), color: text},
    h6: {...heading(15, 23), color: text},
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
    codeBlock: {...blockSpacing, padding: 14},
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
      marginTop: 16,
      marginBottom: 16,
    },
    table: {
      ...blockSpacing,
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
