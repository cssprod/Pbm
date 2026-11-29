import type { IamSession, IamUser } from '../types/studio';

export const HANZO_IAM_CONFIG = {
  issuer: 'https://hanzo.ai',
  authorization_endpoint: 'https://hanzo.ai/v1/iam/oauth/authorize',
  token_endpoint: 'https://hanzo.ai/v1/iam/oauth/token',
  client_id: 'mvee85560-apps',
  scope: 'openid profile email',
} as const;

const SESSION_KEY = 'pbm_studio_iam_session_v1';
const PKCE_STATE_KEY = 'pbm_studio_pkce_state_v1';

interface PkcePendingState {
  verifier: string;
  state: string;
  returnTo: string;
  createdAt: number;
}

export function getRedirectUri(origin?: string): string {
  const resolved =
    origin ?? (typeof window !== 'undefined' ? window.location.origin : 'https://cssprod-pbm.hanzo.app');
  return `${resolved.replace(/\/$/, '')}/auth/callback`;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function generateRandomToken(byteLength = 48): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return toBase64Url(bytes);
}

export async function computeCodeChallenge(verifier: string): Promise<string> {
  const encoded = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return toBase64Url(new Uint8Array(digest));
}

export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function extractUserFromTokens(idToken?: string, accessToken?: string): IamUser {
  const claims =
    (idToken ? decodeJwtPayload(idToken) : null) ??
    (accessToken ? decodeJwtPayload(accessToken) : null) ??
    {};

  const sub = String(claims.sub ?? claims.id ?? 'hanzo-user');
  const preferredUsername =
    typeof claims.preferred_username === 'string'
      ? claims.preferred_username
      : typeof claims.username === 'string'
        ? claims.username
        : undefined;
  const email = typeof claims.email === 'string' ? claims.email : undefined;
  const name =
    typeof claims.name === 'string' && claims.name.trim()
      ? claims.name.trim()
      : preferredUsername ?? email ?? 'Studio Producer';
  const picture = typeof claims.picture === 'string' ? claims.picture : undefined;

  return { sub, name, email, preferredUsername, picture };
}

export async function buildAuthorizeUrl(options?: {
  origin?: string;
  returnTo?: string;
}): Promise<{ url: string; pending: PkcePendingState }> {
  const verifier = generateRandomToken(48);
  const state = generateRandomToken(24);
  const challenge = await computeCodeChallenge(verifier);
  const redirectUri = getRedirectUri(options?.origin);

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: HANZO_IAM_CONFIG.client_id,
    redirect_uri: redirectUri,
    scope: HANZO_IAM_CONFIG.scope,
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  });

  const pending: PkcePendingState = {
    verifier,
    state,
    returnTo: options?.returnTo ?? '/',
    createdAt: Date.now(),
  };

  return {
    url: `${HANZO_IAM_CONFIG.authorization_endpoint}?${params.toString()}`,
    pending,
  };
}

export async function startHanzoLogin(): Promise<void> {
  const returnTo = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  const { url, pending } = await buildAuthorizeUrl({
    origin: window.location.origin,
    returnTo: returnTo.startsWith('/auth/callback') ? '/' : returnTo,
  });
  sessionStorage.setItem(PKCE_STATE_KEY, JSON.stringify(pending));
  window.location.assign(url);
}

export function loadIamSession(): IamSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as IamSession;
    if (!session?.accessToken || !session?.user) return null;
    if (session.expiresAt && session.expiresAt <= Date.now() + 15_000) {
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function saveIamSession(session: IamSession): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore storage errors
  }
}

export function clearIamSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SESSION_KEY);
    window.sessionStorage.removeItem(PKCE_STATE_KEY);
  } catch {
    // ignore storage errors
  }
}

export interface AuthCallbackResult {
  session: IamSession;
  returnTo: string;
}

export async function handleHanzoAuthCallback(
  search: string,
  fetchFn: typeof fetch = fetch,
): Promise<AuthCallbackResult> {
  const params = new URLSearchParams(search);
  const oauthError = params.get('error');
  if (oauthError) {
    const desc = params.get('error_description') ?? oauthError;
    throw new Error(`Hanzo IAM sign-in cancelled or failed: ${desc}`);
  }

  const code = params.get('code');
  const returnedState = params.get('state');
  if (!code) {
    throw new Error('Missing authorization code in OAuth callback.');
  }

  const pendingRaw = sessionStorage.getItem(PKCE_STATE_KEY);
  sessionStorage.removeItem(PKCE_STATE_KEY);
  if (!pendingRaw) {
    throw new Error('Missing PKCE session state. Please try signing in again.');
  }

  const pending = JSON.parse(pendingRaw) as PkcePendingState;
  if (!returnedState || returnedState !== pending.state) {
    throw new Error('OAuth state mismatch. Please retry sign-in.');
  }

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: HANZO_IAM_CONFIG.client_id,
    code,
    redirect_uri: getRedirectUri(),
    code_verifier: pending.verifier,
  });

  const resp = await fetchFn(HANZO_IAM_CONFIG.token_endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: body.toString(),
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(
      `Hanzo IAM token exchange failed (${resp.status})${errText ? `: ${errText.slice(0, 180)}` : ''}`,
    );
  }

  const tokenData = (await resp.json()) as {
    access_token?: string;
    id_token?: string;
    refresh_token?: string;
    expires_in?: number;
  };

  if (!tokenData.access_token) {
    throw new Error('Hanzo IAM token response did not contain an access_token.');
  }

  const expiresInSec = typeof tokenData.expires_in === 'number' ? tokenData.expires_in : 3600;
  const session: IamSession = {
    accessToken: tokenData.access_token,
    idToken: tokenData.id_token,
    refreshToken: tokenData.refresh_token,
    expiresAt: Date.now() + expiresInSec * 1000,
    user: extractUserFromTokens(tokenData.id_token, tokenData.access_token),
  };

  saveIamSession(session);
  return {
    session,
    returnTo: pending.returnTo || '/',
  };
}
