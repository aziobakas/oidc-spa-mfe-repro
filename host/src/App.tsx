import React, { useEffect, useRef, useState } from 'react';
import { createRemoteAppComponent } from '@module-federation/bridge-react';
import { initReactOidc } from './initReactOidc';

// React remote loaded via bridge (handles React 17 host / React 19 remote)
const ReactRemoteComponent = createRemoteAppComponent({
  // @ts-ignore Module Federation remote, resolved at runtime
  loader: () => import('react_remote/Component'),
  loading: () => <p>Loading React remote...</p>,
  fallback: (err: any) => <p style={{ color: 'red' }}>React remote error: {String(err)}</p>,
});

function ReactRemote() {
  useEffect(() => {
    // Trigger OIDC init lazily when this component mounts.
    // This calls createOidc inside the React remote's own bundle.
    initReactOidc();
  }, []);

  return <ReactRemoteComponent />;
}

function AngularRemote() {
  const ref = useRef<HTMLDivElement>(null);
  const bridgeRef = useRef<{ destroy(info: { dom: HTMLElement }): void } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    // @ts-ignore Angular remote, no type declarations
    import('angular_remote/bridge')
      .then((mod: any) => {
        if (!mounted || !ref.current) return;
        const bridge = mod.default();
        bridgeRef.current = bridge;
        bridge.render({ dom: ref.current });
      })
      .catch((err: any) => {
        if (mounted) setError(String(err));
      });
    return () => {
      mounted = false;
      if (bridgeRef.current && ref.current) {
        bridgeRef.current.destroy({ dom: ref.current });
      }
    };
  }, []);

  if (error) return <p style={{ color: 'red' }}>{error}</p>;
  return <div ref={ref} />;
}

export default function App() {
  return (
    <div style={{ fontFamily: 'sans-serif', padding: 24 }}>
      <h1>oidc-spa MFE reproduction</h1>
      <p>Two remotes (React + Angular), each bundling their own copy of oidc-spa.</p>
      <p>Check the browser console for oidc-spa errors.</p>
      <div style={{ display: 'flex', gap: 24 }}>
        <div style={{ flex: 1, border: '1px solid #ccc', padding: 16 }}>
          <h2>React Remote (port 5173)</h2>
          <ReactRemote />
        </div>
        <div style={{ flex: 1, border: '1px solid #ccc', padding: 16 }}>
          <h2>Angular Remote (port 4200)</h2>
          <AngularRemote />
        </div>
      </div>
    </div>
  );
}
