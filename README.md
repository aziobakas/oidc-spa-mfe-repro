# oidc-spa Multi-Instance MFE Reproduction

Minimal reproduction for [keycloakify/oidc-spa#169](https://github.com/keycloakify/oidc-spa/issues/169).

Two Module Federation remotes (React + Angular), each bundling their own copy of `oidc-spa`, loaded by a single host on the same page. Both remotes use the same Keycloak client ID.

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

## What to expect

Each remote bundles its own copy of oidc-spa. When the host calls `oidcEarlyInit` for both, two separate module-scoped instances are created. This causes:

- Two `postMessage` listeners for iframe session restoration (`stopImmediatePropagation` blocks the second listener)
- Both instances try to consume the auth callback URL
- `createOidc` memoization is per-bundle, so even with the same client ID, two separate OIDC instances are created

## Architecture

```
host (port 4000, rsbuild, React 17)
├── loads react_remote/oidc and angular_remote/oidc
├── calls oidcEarlyInit for each
├── renders both remotes

react-remote (port 5173, rsbuild, React 19)
├── bundles its own oidc-spa 10.2.0
├── exposes ./oidc and ./Component

angular-remote (port 4200, Angular CLI + custom-webpack, Angular 21)
├── bundles its own oidc-spa 10.1.1
├── exposes ./oidc and ./bridge
```

Each remote has its own `node_modules/oidc-spa`, so module-scoped state (memoization map, earlyInit state, message listeners) is not shared between them.
