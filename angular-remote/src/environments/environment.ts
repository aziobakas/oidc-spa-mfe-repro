declare const process: { env: Record<string, string> };

export const environment = {
  issuerUri: process.env.OIDC_ISSUER_URI,
  clientId: process.env.OIDC_CLIENT_ID,
};
