import 'zone.js';
import { ApplicationRef, Component, createComponent, EnvironmentInjector, provideZoneChangeDetection } from '@angular/core';
import { createApplication } from '@angular/platform-browser';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { createOidc } from 'oidc-spa/core';
import type { Oidc } from 'oidc-spa/core';
import { environment } from './environments/environment';

@Component({
  selector: 'app-status',
  standalone: true,
  template: '<p>Angular Remote: {{ status }}</p>',
})
class StatusComponent {
  status = 'initializing...';
}

export default function bridge() {
  let appRef: ApplicationRef | null = null;
  let hostElement: HTMLElement | null = null;

  return {
    async render(info: { dom: HTMLElement }) {
      const { dom } = info;

      if (appRef) {
        appRef.destroy();
        if (hostElement && dom.contains(hostElement)) {
          dom.removeChild(hostElement);
        }
      }

      appRef = await createApplication({
        providers: [
          provideZoneChangeDetection({ eventCoalescing: true }),
          provideAnimationsAsync(),
        ],
      });

      // This calls createOidc from the Angular bundle's copy of oidc-spa.
      // It will read earlyInit exports from the Angular bundle's module scope.
      const oidc: Oidc = await createOidc({
        issuerUri: environment.issuerUri,
        clientId: environment.clientId,
        autoLogin: true,
        BASE_URL: '/',
        debugLogs: true,
      });

      hostElement = document.createElement('div');
      dom.appendChild(hostElement);

      const envInjector = appRef.injector.get(EnvironmentInjector);
      const componentRef = createComponent(StatusComponent, {
        hostElement,
        environmentInjector: envInjector,
      });

      componentRef.instance.status = oidc.isUserLoggedIn
        ? `Logged in as ${(oidc as Oidc.LoggedIn).getDecodedIdToken().sub}`
        : 'Not logged in';

      appRef.attachView(componentRef.hostView);
      componentRef.changeDetectorRef.detectChanges();
    },

    destroy(info: { dom: HTMLElement }) {
      if (appRef) {
        appRef.destroy();
        appRef = null;
      }
      if (hostElement && info.dom && info.dom.contains(hostElement)) {
        info.dom.removeChild(hostElement);
      }
      hostElement = null;
    },
  };
}
