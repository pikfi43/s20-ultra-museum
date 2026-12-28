import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { headersFor, workerSource } from '../../scripts/basis-worker';

const rules = readFileSync('public/_headers', 'utf8');
describe('security headers', () => {
  it('keeps eval away from the page and gives it to the decoder only', () => {
    for (const path of ['/', '/assets/index.js', '/basis/basis_transcoder.js']) {
      const csp = headersFor(rules, path)['content-security-policy']!;
      expect(csp).toContain("default-src 'none'");
      expect(csp).not.toContain("'unsafe-eval'");
    }
    expect(headersFor(rules, '/basis/ktx2-worker.js')['content-security-policy']).toContain("'unsafe-eval'");
  });
  it('keeps the general rules on the decoder too', () => {
    expect(headersFor(rules, '/basis/ktx2-worker.js')['x-content-type-options']).toBe('nosniff');
  });
});
describe('decoder worker', () => {
  it('is one valid script with the transcoder inside', () => {
    const code = workerSource();
    expect(() => new Function(code)).not.toThrow();
    expect(code).toContain('_BasisFormat');
    expect(code).toContain("addEventListener( 'message'");
  });
});
