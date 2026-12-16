import React from 'react';

interface SuggestedPromptsRowProps {
  prompts: string[];
  onSelect: (prompt: string) => void;
  disabled?: boolean;
}

/** Suggested prompt chips are intentionally omitted from the chat composer. */
export const SuggestedPromptsRow: React.FC<SuggestedPromptsRowProps> = ({
  prompts,
  onSelect,
  disabled = false,
}) => {
  void prompts;
  void onSelect;
  void disabled;
  return null;
};
