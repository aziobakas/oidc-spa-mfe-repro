/**
 * Calls oidcEarlyInit from both remotes before loading the app.
 *
 * This is the core of the issue: each remote bundles its own copy of
 * oidc-spa, so calling oidcEarlyInit twice registers two postMessage
 * listeners. oidc-spa's stopImmediatePropagation prevents the second
 * listener from ever receiving iframe auth responses.
 *
 * We force sessionRestorationMethod: 'iframe' because the bug only
 * manifests during iframe-based session restoration (which is the
 * default in production when app and auth share a parent domain).
 */

interface OidcModule {
  oidcEarlyInit: (params?: Record<string, unknown>) => {
    shouldLoadApp: boolean;
  };
}

async function loadRemote(
  loader: () => Promise<OidcModule>,
): Promise<OidcModule | null> {
  try {
    return await loader();
  } catch {
    return null;
  }
}

// Count oidc-spa's message listeners to demonstrate the conflict.
// oidc-spa registers with { capture: true } so we detect that.
const originalAddEventListener = window.addEventListener.bind(window);
let oidcListenerCount = 0;
window.addEventListener = function (
  type: string,
  listener: any,
  options?: any,
) {
  if (type === "message" && options?.capture === true) {
    oidcListenerCount++;
    console.warn(
      `[MFE host] oidc-spa postMessage listener #${oidcListenerCount} registered (capture: true).`,
    );
  }
  return originalAddEventListener(type, listener, options);
} as typeof window.addEventListener;

async function initApp() {
  try {
    const [reactRemote, angularRemote] = await Promise.all([
      // @ts-ignore Angular remote, no type declarations
      loadRemote(() => import("react_remote/oidc")),
      // @ts-ignore Angular remote, no type declarations
      loadRemote(() => import("angular_remote/oidc")),
    ]);

    console.log(
      "[MFE host] Calling oidcEarlyInit for React remote (iframe mode)...",
    );
    const reactResult = reactRemote?.oidcEarlyInit?.({
      BASE_URL: "/",
      sessionRestorationMethod: "iframe",
    }) ?? { shouldLoadApp: true };
    console.log("[MFE host] React earlyInit result:", reactResult);

    console.log(
      "[MFE host] Calling oidcEarlyInit for Angular remote (iframe mode)...",
    );
    const angularResult = angularRemote?.oidcEarlyInit?.({
      BASE_URL: "/",
      sessionRestorationMethod: "iframe",
    }) ?? { shouldLoadApp: true };
    console.log("[MFE host] Angular earlyInit result:", angularResult);

    if (oidcListenerCount >= 2) {
      console.error(
        `[MFE host] PROBLEM: ${oidcListenerCount} oidc-spa postMessage listeners registered. ` +
          `The first listener calls stopImmediatePropagation, which prevents listener #2+ ` +
          `from receiving iframe auth responses. Only the first remote can restore its session.`,
      );
    }

    if (reactResult.shouldLoadApp && angularResult.shouldLoadApp) {
      await import("./bootstrap");
    }
  } catch {
    await import("./bootstrap");
  }
}

initApp();
