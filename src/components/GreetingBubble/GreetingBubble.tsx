import React from 'react';

interface GreetingBubbleProps {
  text: string;
}

/** The unsolicited onboarding greeting is intentionally not rendered. */
export const GreetingBubble: React.FC<GreetingBubbleProps> = ({text}) => {
  void text;
  return null;
};
