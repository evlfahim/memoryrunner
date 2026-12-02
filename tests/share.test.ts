import { describe, it, expect } from 'vitest';
import { encodeSeedHash, decodeSeed, shareUrl } from '../src/core/share';

describe('share', () => {
  it('encodes seed into hash', () => {
    expect(encodeSeedHash(42)).toBe('#seed=42');
  });
  it('decodes from hash', () => {
    expect(decodeSeed('https://x.test/?a=1#seed=42')).toBe(42);
  });
  it('decodes from query (back-compat)', () => {
    expect(decodeSeed('https://x.test/?seed=7')).toBe(7);
  });
  it('returns null when absent', () => {
    expect(decodeSeed('https://x.test/')).toBeNull();
  });
  it('builds share URL with hash', () => {
    const u = shareUrl('https://x.test/app?seed=1', 99);
    expect(u).toContain('#seed=99');
  });
});
