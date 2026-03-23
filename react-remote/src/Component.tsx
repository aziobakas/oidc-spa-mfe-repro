import React, { useEffect, useState } from 'react';
import { initOidc } from './oidc';
import type { Oidc } from 'oidc-spa/core';

function OidcStatus() {
  const [status, setStatus] = useState('Initializing OIDC...');

  useEffect(() => {
    let mounted = true;
    initOidc()
      .then((oidc: Oidc) => {
        if (!mounted) return;
        if (oidc.isUserLoggedIn) {
          const token = (oidc as Oidc.LoggedIn).getDecodedIdToken();
          setStatus(`Logged in as ${token.sub}`);
        } else {
          setStatus('Not logged in');
        }
      })
      .catch((err) => {
        if (mounted) setStatus(`Error: ${err}`);
      });
    return () => { mounted = false; };
  }, []);

  return <p>React Remote: {status}</p>;
}

export default function Component() {
  return <OidcStatus />;
}
