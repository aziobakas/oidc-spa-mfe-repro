/**
 * WORKAROUND: oidc-spa multi-instance MFE bootstrap.
 *
 * IMPORTANT: This workaround only works when each remote uses a DIFFERENT
 * Keycloak client ID. With the same client ID, the earlyInit postMessage
 * listener registered by the first remote calls stopImmediatePropagation
 * on ALL oidc-spa iframe messages, blocking the second remote's iframe
 * session restoration regardless of callback routing or listener ordering.
 *
 * With different client IDs, each remote's createOidc creates a separate
 * iframe that gets its own auth response. The earlyInit listener from the
 * first remote only captures messages for its own iframe, and the second
 * remote's createOidc (called lazily) creates a new iframe whose response
 * arrives after the first listener has already processed its own.
 *
 * The workaround addresses three issues:
 *
 * 1. Listener ordering: the "primary" remote (Angular/DM) always calls
 *    earlyInit first with sessionRestorationMethod: 'iframe'. The
 *    "secondary" remote (React/Payment) calls earlyInit without forcing
 *    iframe, deferring its createOidc to component mount time.
 *
 * 2. Callback routing: when a Keycloak redirect callback is in the URL,
 *    we inspect oidc-spa's localStorage state to determine which client
 *    owns it. We temporarily hide the URL fragment from the non-owning
 *    remote's earlyInit, then restore it.
 *
 * 3. Lazy initialization: the React remote's createOidc (with autoLogin)
 *    is deferred to when the component mounts. This prevents autoLogin
 *    redirect on pages that don't render the React remote.
 *
 * To switch between the broken and workaround versions, change
 * the import in index.tsx.
 */

interface OidcModule {
  oidcEarlyInit: (params?: Record<string, unknown>) => { shouldLoadApp: boolean };
  initOidc?: () => Promise<void>;
}

async function loadRemote(loader: () => Promise<OidcModule>, retries = 3): Promise<OidcModule | null> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await loader();
    } catch {
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 100 * (attempt + 1)));
      }
    }
  }
  return null;
}

/**
 * Determine which remote owns the current auth callback.
 *
 * oidc-spa stores state in localStorage keyed as "oidc.<state>".
 * The configId inside encodes issuerUri + clientId, so we can
 * match it to a remote.
 *
 * NOTE: This requires different client IDs per remote. With the same
 * client ID, the configId is identical and we cannot distinguish owners.
 */
const REACT_CLIENT_ID = import.meta.env.PUBLIC_REACT_CLIENT_ID ?? '';

function getCallbackOwner(): 'react' | 'angular' | 'none' {
  const hash = window.location.hash;
  if (!hash.includes('state=')) return 'none';

  const state = new URLSearchParams(hash.replace(/^#/, '')).get('state');
  if (!state) return 'none';

  try {
    const stored = JSON.parse(localStorage.getItem(`oidc.${state}`) ?? '');
    const configId: string = stored?.data?.configId ?? '';
    return configId.includes(REACT_CLIENT_ID) ? 'react' : 'angular';
  } catch {
    return 'none';
  }
}

/** Strip the auth callback fragment from the URL via replaceState. */
function hideFragment(): string | null {
  const href = window.location.href;
  if (!window.location.hash.includes('state=')) return null;
  history.replaceState({}, '', window.location.pathname + window.location.search);
  return href;
}

/** Restore a previously hidden URL fragment. */
function restoreFragment(href: string) {
  history.replaceState({}, '', href.slice(window.location.origin.length));
}

function earlyInit(mod: OidcModule | null, opts?: Record<string, unknown>): boolean {
  if (!mod?.oidcEarlyInit) return true;
  return mod.oidcEarlyInit({ BASE_URL: '/', ...opts }).shouldLoadApp;
}

async function initApp() {
  try {
    const [reactRemote, angularRemote] = await Promise.all([
      loadRemote(() => import('react_remote/oidc')),
      // @ts-ignore Angular remote, no type declarations
      loadRemote(() => import('angular_remote/oidc')),
    ]);

    const owner = getCallbackOwner();
    let shouldLoad: boolean;

    if (owner === 'react') {
      // React callback in the URL. Hide it so Angular's earlyInit
      // doesn't consume it, then restore before React's earlyInit.
      const saved = hideFragment();
      earlyInit(angularRemote, { sessionRestorationMethod: 'iframe' });
      if (saved) restoreFragment(saved);
      shouldLoad = earlyInit(reactRemote);
      // Trigger React's createOidc immediately so it can process the callback.
      reactRemote?.initOidc?.().catch(() => {});
    } else {
      // Angular callback or no callback. Angular registers its listener
      // first so its iframe session restoration works correctly.
      earlyInit(angularRemote, { sessionRestorationMethod: 'iframe' });
      shouldLoad = earlyInit(reactRemote);
      // Do NOT call reactRemote.initOidc() here. Defer it to when
      // React remote pages mount to avoid autoLogin redirect on
      // unrelated pages.
    }

    if (shouldLoad) await import('./bootstrap');
  } catch {
    await import('./bootstrap');
  }
}

initApp();
