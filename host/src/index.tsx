window.addEventListener('unhandledrejection', (e) => {
  console.error('[unhandled rejection]', e.reason);
});

// BROKEN: two oidcEarlyInit calls, two postMessage listeners, stopImmediatePropagation conflict
// import('./bootstrap.lazy');

// WORKAROUND: callback routing, fragment hiding, listener ordering, lazy init
import('./bootstrap.lazy.workaround');
