import React from 'react';
import {WebsiteProjectBubble} from '../../components/WebsiteProjectBubble';
import type {TalentUI} from './TalentUIRegistry';
import type {TalentResult} from './types';

export class WebsiteProjectTalentUI implements TalentUI {
  readonly name = 'create_website';

  renderResult(result: TalentResult): React.ReactNode {
    if (result.type !== 'project') {
      return null;
    }
    return <WebsiteProjectBubble result={result} />;
  }
}
