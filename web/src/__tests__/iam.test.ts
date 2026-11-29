import { describe, expect, it } from 'vitest';
import {
  HANZO_IAM_CONFIG,
  buildAuthorizeUrl,
  computeCodeChallenge,
  decodeJwtPayload,
  extractUserFromTokens,
} from '../lib/iam';
import {
  HANZO_AI_ENDPOINT,
  HANZO_AI_MODEL,
  buildGroundedSystemPrompt,
} from '../lib/hanzoAi';
import { SEED_EPISODES, SEED_LORE } from '../data/seed';

describe('Hanzo IAM OIDC PKCE & Hanzo AI Grounding', () => {
  it('builds a valid S256 PKCE authorization URL with required client_id and redirect_uri', async () => {
    const { url, pending } = await buildAuthorizeUrl({
      origin: 'https://cssprod-pbm.hanzo.app',
      returnTo: '/decisions',
    });

    const parsed = new URL(url);
    expect(`${parsed.origin}${parsed.pathname}`).toBe(HANZO_IAM_CONFIG.authorization_endpoint);
    expect(parsed.searchParams.get('client_id')).toBe('mvee85560-apps');
    expect(parsed.searchParams.get('redirect_uri')).toBe(
      'https://cssprod-pbm.hanzo.app/auth/callback',
    );
    expect(parsed.searchParams.get('scope')).toBe('openid profile email');
    expect(parsed.searchParams.get('response_type')).toBe('code');
    expect(parsed.searchParams.get('code_challenge_method')).toBe('S256');
    expect(parsed.searchParams.get('state')).toBe(pending.state);

    const recomputedChallenge = await computeCodeChallenge(pending.verifier);
    expect(parsed.searchParams.get('code_challenge')).toBe(recomputedChallenge);
    expect(pending.returnTo).toBe('/decisions');
  });

  it('decodes JWT user claims safely', () => {
    const header = btoa(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
    const payload = btoa(
      JSON.stringify({
        sub: 'user_randy',
        name: 'Randy',
        email: 'randy@cssprod.example',
      }),
    );
    const fakeJwt = `${header}.${payload}.sig`;
    expect(decodeJwtPayload(fakeJwt)).toMatchObject({ sub: 'user_randy', name: 'Randy' });
    expect(extractUserFromTokens(fakeJwt)).toEqual({
      sub: 'user_randy',
      name: 'Randy',
      email: 'randy@cssprod.example',
      preferredUsername: undefined,
      picture: undefined,
    });
  });

  it('grounds Hanzo AI prompts in episode metadata, ITF lore, and enso-auto model', () => {
    expect(HANZO_AI_ENDPOINT).toBe('https://api.hanzo.ai/v1/chat/completions');
    expect(HANZO_AI_MODEL).toBe('enso-auto');

    const prompt = buildGroundedSystemPrompt(SEED_EPISODES[0], SEED_LORE.slice(0, 3));
    expect(prompt).toContain('EP001');
    expect(prompt).toContain('Courtesy');
    expect(prompt).toContain('SD-01');
    expect(prompt).toContain('Non-negotiable child-safety rules');
    expect(prompt).toContain('[VERIFY]');
  });
});
