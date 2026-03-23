/**
 * WORKAROUND: oidc-spa multi-instance MFE bootstrap.
 *
 * This file shows the workaround that makes two separate oidc-spa bundles
 * coexist on the same page. The key insight: only ONE remote calls
 * oidcEarlyInit. The second remote skips earlyInit entirely and defers
 * its createOidc call to when its component mounts.
 *
 * This avoids:
 *   1. Listener conflict: only one postMessage listener is registered,
 *      so stopImmediatePropagation has nothing to block.
 *   2. Callback collision: only one remote consumes the auth callback.
 *   3. Redirect loops: the second remote's autoLogin only triggers
 *      when its component mounts, not on every page load.
 *
 * In production with different client IDs per remote, you can also
 * route callbacks by inspecting oidc-spa's localStorage state entries
 * and temporarily hiding the URL fragment from the non-owning remote.
 * See cc-administration-ui/src/bootstrap.lazy.tsx for that approach.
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

function earlyInit(mod: OidcModule | null, opts?: Record<string, unknown>): boolean {
  if (!mod?.oidcEarlyInit) return true;
  return mod.oidcEarlyInit({ BASE_URL: '/', ...opts }).shouldLoadApp;
}

async function initApp() {
  try {
    console.log('[workaround] Loading remote OIDC modules...');
    const [, angularRemote] = await Promise.all([
      // Load React remote's oidc module (but don't call earlyInit).
      loadRemote(() => import('react_remote/oidc')),
      // @ts-ignore Angular remote, no type declarations
      loadRemote(() => import('angular_remote/oidc')),
    ]);
    console.log('[workaround] Remotes loaded.');

    // Only Angular (the "primary" remote) calls earlyInit.
    // This registers a single postMessage listener for iframe session
    // restoration, avoiding the stopImmediatePropagation conflict.
    console.log('[workaround] Calling Angular earlyInit (iframe)...');
    const shouldLoad = earlyInit(angularRemote, { sessionRestorationMethod: 'iframe' });
    console.log('[workaround] Angular shouldLoad:', shouldLoad);

    // React's earlyInit is intentionally skipped. When the React remote
    // component mounts, it calls createOidc which performs its own
    // iframe session restoration with a fresh postMessage listener.
    // Since Angular's earlyInit listener is already done by then,
    // there is no stopImmediatePropagation conflict.

    if (shouldLoad) {
      console.log('[workaround] Loading bootstrap...');
      await import('./bootstrap');
    } else {
      console.log('[workaround] shouldLoadApp is false, not loading bootstrap');
    }
  } catch (err) {
    console.error('[workaround] Error during init:', err);
    await import('./bootstrap');
  }
}

initApp();
