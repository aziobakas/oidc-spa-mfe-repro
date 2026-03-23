import { pluginModuleFederation } from "@module-federation/rsbuild-plugin";
import { defineConfig } from "@rsbuild/core";
import { pluginReact } from "@rsbuild/plugin-react";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(process.cwd(), "..", ".env") });

export default defineConfig({
  server: {
    port: 5173,
    host: "localhost",
  },
  source: {
    define: {
      "import.meta.env.PUBLIC_OIDC_ISSUER_URI": JSON.stringify(
        process.env.OIDC_ISSUER_URI || "",
      ),
      "import.meta.env.PUBLIC_OIDC_CLIENT_ID": JSON.stringify(
        process.env.OIDC_CLIENT_ID || "",
      ),
    },
  },
  dev: {
    assetPrefix: "http://localhost:5173",
    lazyCompilation: false,
  },
  tools: {
    rspack: (config) => {
      delete config.optimization?.splitChunks;
      return config;
    },
  },
  plugins: [
    pluginReact(),
    pluginModuleFederation({
      name: "react_remote",
      exposes: {
        "./oidc": "./src/oidc.tsx",
        "./Component": "./src/export-component.tsx",
      },
    }),
  ],
});
