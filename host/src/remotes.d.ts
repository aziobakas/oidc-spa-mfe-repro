declare module 'react_remote/oidc' {
  export const oidcEarlyInit: (params?: Record<string, unknown>) => { shouldLoadApp: boolean };
}

declare module 'react_remote/Component' {
  const Component: React.ComponentType;
  export default Component;
}

declare module 'angular_remote/oidc' {
  export const oidcEarlyInit: (params?: Record<string, unknown>) => { shouldLoadApp: boolean };
}

declare module 'angular_remote/bridge' {
  export default function bridge(): {
    render(info: { dom: HTMLElement }): Promise<void>;
    destroy(info: { dom: HTMLElement }): void;
  };
}
