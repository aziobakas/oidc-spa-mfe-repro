/**
 * Lazy trigger for React remote's OIDC initialization.
 * Called when React remote pages mount, not at startup.
 * This avoids autoLogin redirecting on unrelated pages.
 */
let initialized = false;

export function initReactOidc() {
  if (initialized) return;
  initialized = true;

  import('react_remote/oidc')
    .then((mod: { initOidc?: () => Promise<void> }) => {
      mod.initOidc?.();
    })
    .catch(() => {});
}
