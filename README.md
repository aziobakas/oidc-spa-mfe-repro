# oidc-spa Multi-Instance MFE Reproduction

Minimal reproduction for [keycloakify/oidc-spa#169](https://github.com/keycloakify/oidc-spa/issues/169).

Two Module Federation remotes (React + Angular), each bundling their own copy of `oidc-spa`, loaded by a single host on the same page.

## Setup

1. Create a Keycloak client. Add these redirect URIs:
   - `http://localhost:4000/*`
   - `http://localhost:5173/*`
   - `http://localhost:4200/*`

2. Copy `.env.example` to `.env` and fill in your Keycloak details.

3. Install and run:

```bash
pnpm install
pnpm dev
```

4. Open `http://localhost:4000`

5. Allow third-party cookies for your Keycloak domain (required for iframe session restoration on localhost).

## Switching between broken and workaround

Edit `host/src/index.tsx` to toggle the import:

```ts
// BROKEN: two oidcEarlyInit calls, stopImmediatePropagation conflict
import('./bootstrap.lazy');

// WORKAROUND: callback routing, listener ordering, lazy init
// import('./bootstrap.lazy.workaround');
```

## What happens (broken version)

Each remote bundles its own copy of oidc-spa. When the host calls `oidcEarlyInit` for both, two separate module-scoped instances are created. This causes:

1. **Two `postMessage` listeners** registered with `{ capture: true }`. The first listener calls `stopImmediatePropagation` on any message starting with the oidc-spa iframe prefix, blocking the second listener from ever receiving its iframe auth response.

2. **Callback collision**: both instances try to consume the auth callback URL fragment.

3. **Separate `createOidc` memoization** per bundle, so even with the same client ID, two independent OIDC instances are created.

The second remote's `createOidc` times out with: "The silent sign-in process timed out."

## Workaround (requires two different client IDs)

The workaround in `bootstrap.lazy.workaround.tsx` uses three techniques:

1. **Callback routing**: inspect `oidc.<state>` in localStorage to determine which client ID owns the auth callback, then temporarily hide the URL fragment from the non-owning remote's `earlyInit`.

2. **Listener ordering**: the "primary" remote (Angular) always calls `earlyInit` first with `sessionRestorationMethod: 'iframe'`. The "secondary" remote (React) calls `earlyInit` without forcing iframe.

3. **Lazy initialization**: the React remote's `createOidc` (with `autoLogin: true`) is deferred to when its component mounts, preventing unwanted redirects on pages that don't render it.

**This workaround only works with different client IDs per remote.** With a single client ID, the `stopImmediatePropagation` in the first remote's earlyInit listener blocks ALL oidc-spa iframe messages unconditionally (it checks only the message prefix, not the state or client ID). The second remote's iframe response is always consumed by the first listener.

## Architecture

```
host (port 4000, rsbuild, React 17)
├── loads react_remote/oidc and angular_remote/oidc
├── calls oidcEarlyInit for each
├── renders both remotes via @module-federation/bridge-react

react-remote (port 5173, rsbuild, React 19)
├── bundles its own oidc-spa 10.2.0
├── exposes ./oidc and ./Component (via createBridgeComponent)

angular-remote (port 4200, Angular CLI + custom-webpack, Angular 21)
├── bundles its own oidc-spa 10.1.1
├── exposes ./oidc and ./bridge
```

Each remote has its own `node_modules/oidc-spa`, so module-scoped state (memoization map, earlyInit state, message listeners) is not shared between them.
