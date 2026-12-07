import {
  ONBOARDING_PALS,
  TOPIC_TO_PAL,
  entryId,
  resolvePalForTopic,
} from '../onboardingPals';
import {TOPIC_KEYS} from '../types';

const ID_PATTERN = /^[^/]+\/[^/]+\/[^/]+\.gguf$/;

const allEntries = ONBOARDING_PALS.flatMap(p =>
  p.models.map(m => [p.key, m.tier, m] as const),
);

describe('onboardingPals', () => {
  it('exposes five pals (pip/codie/sage/echo/muse)', () => {
    expect(ONBOARDING_PALS.map(p => p.key)).toEqual([
      'pip',
      'codie',
      'sage',
      'echo',
      'muse',
    ]);
  });

  it('maps every topic key to a pal; else falls back to pip', () => {
    for (const key of TOPIC_KEYS) {
      expect(TOPIC_TO_PAL[key]).toBeDefined();
    }
    expect(TOPIC_TO_PAL.else.key).toBe('pip');
    expect(TOPIC_TO_PAL.smartchat.key).toBe('pip');
  });

  it('resolvePalForTopic handles null (treated as else → pip)', () => {
    expect(resolvePalForTopic(null).key).toBe('pip');
  });

  it.each(ONBOARDING_PALS.map(p => [p.key, p] as const))(
    'pal %s exposes the single balanced SoRa model',
    (_key, pal) => {
      expect(pal.models).toHaveLength(1);
      expect(pal.models.map(model => model.tier)).toEqual(['balanced']);
      expect(pal.models[0].recommended).toBe(true);
      expect(pal.models[0].displayName).toBe('LocalMind AI');
      expect(pal.models[0].repo).toContain('DeepSeek-R1-Distill-Qwen-1.5B');
    },
  );

  it.each(allEntries)(
    '%s/%s entry has non-empty repo/filename and id matches the canonical shape',
    (_palKey, _tier, entry) => {
      expect(entry.repo.length).toBeGreaterThan(0);
      expect(entry.filename.length).toBeGreaterThan(0);
      expect(entryId(entry)).toMatch(ID_PATTERN);
    },
  );

  it.each(allEntries)(
    '%s/%s entry downloadUrl equals huggingface.co/<repo>/resolve/main/<filename>',
    (_palKey, _tier, entry) => {
      expect(entry.downloadUrl).toBe(
        `https://huggingface.co/${entry.repo}/resolve/main/${entry.filename}`,
      );
    },
  );

  it.each(allEntries)(
    '%s/%s entry has populated picker fields (sizeBytes, params, displayName, author)',
    (_palKey, _tier, entry) => {
      expect(entry.sizeBytes).toBeGreaterThan(0);
      expect(entry.params).toBeGreaterThan(0);
      expect(entry.displayName.length).toBeGreaterThan(0);
      expect(entry.author.length).toBeGreaterThan(0);
    },
  );
});
