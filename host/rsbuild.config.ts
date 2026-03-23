import { pluginModuleFederation } from "@module-federation/rsbuild-plugin";
import { defineConfig } from "@rsbuild/core";
import { pluginReact } from "@rsbuild/plugin-react";

export default defineConfig({
  server: {
    port: 4000,
    host: "localhost",
  },
  html: { template: "./index.html" },
  plugins: [
    pluginReact(),
    pluginModuleFederation({
      name: "host",
      shareStrategy: "loaded-first",
      remotes: {
        react_remote: "react_remote@http://localhost:5173/mf-manifest.json",
        angular_remote: "angular_remote@http://localhost:4200/remoteEntry.js",
      },
      // Don't share react/react-dom: host uses React 17, remote uses React 19.
      // Each bundles its own copy.
      shared: {
        react: {
          singleton: true,
          requiredVersion: "17.0.2",
          eager: true,
        },
        "react-dom": {
          singleton: true,
          requiredVersion: "17.0.2",
          eager: true,
        },
      },
    }),
  ],
});
