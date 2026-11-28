import {SORA_PERSONA_PROMPT} from '../soraPersona';

describe('SoRa assistant persona', () => {
  it('identifies SoRa and attributes the product to its creator', () => {
    expect(SORA_PERSONA_PROMPT).toContain('You are SoRa');
    expect(SORA_PERSONA_PROMPT).toContain('Ливиу Обухов Лилиановичь');
    expect(SORA_PERSONA_PROMPT).toContain('Never claim that a model vendor');
  });

  it('provides emotional-intelligence and evidence-based web-search guidance', () => {
    expect(SORA_PERSONA_PROMPT).toContain('EMOTIONAL INTELLIGENCE AND COMMUNICATION');
    expect(SORA_PERSONA_PROMPT).toContain('CURRENT INFORMATION AND WEB SEARCH');
    expect(SORA_PERSONA_PROMPT).toContain('Never claim to have searched the live internet');
  });

  it('does not promise cross-device or cross-website memory synchronization', () => {
    expect(SORA_PERSONA_PROMPT).toContain('device-local and shared across SoRa chat sessions');
    expect(SORA_PERSONA_PROMPT).toContain('Do not claim that it synchronizes across devices');
  });

  it('limits creator context to the approved non-sensitive product preferences', () => {
    expect(SORA_PERSONA_PROMPT).toContain('values reliable functionality, privacy');
    expect(SORA_PERSONA_PROMPT).toContain('Do not expose private details');
  });
});
