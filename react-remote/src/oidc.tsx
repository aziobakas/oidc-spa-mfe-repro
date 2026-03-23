import { oidcEarlyInit } from 'oidc-spa/entrypoint';
import { createOidc } from 'oidc-spa/core';
import type { Oidc } from 'oidc-spa/core';

export { oidcEarlyInit };

let prOidc: Promise<Oidc> | null = null;

export function initOidc(): Promise<Oidc> {
  if (prOidc) return prOidc;
  console.log('[React remote] initOidc: calling createOidc...');
  prOidc = createOidc({
    issuerUri: import.meta.env.PUBLIC_OIDC_ISSUER_URI,
    clientId: import.meta.env.PUBLIC_OIDC_CLIENT_ID,
    autoLogin: true,
    BASE_URL: '/',
    debugLogs: true,
  });
  prOidc
    .then(() => console.log('[React remote] createOidc resolved'))
    .catch((err: unknown) => console.error('[React remote] createOidc rejected', err));
  return prOidc;
}

export function getOidc(): Promise<Oidc> {
  if (!prOidc) throw new Error('initOidc not called');
  return prOidc;
}
