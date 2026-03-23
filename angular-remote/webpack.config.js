const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "..", ".env") });

// Resolve webpack from @angular-devkit/build-angular to avoid version
// conflicts with other workspace packages that may use a different webpack.
const angularWebpackPath = require.resolve("webpack", {
  paths: [require.resolve("@angular-devkit/build-angular")],
});
const webpack = require(angularWebpackPath);
const { container } = webpack;

module.exports = {
  output: {
    uniqueName: "angular_remote",
    publicPath: "auto",
    scriptType: "text/javascript",
  },
  optimization: {
    runtimeChunk: false,
  },
  plugins: [
    new webpack.DefinePlugin({
      "process.env.OIDC_ISSUER_URI": JSON.stringify(
        process.env.OIDC_ISSUER_URI || "",
      ),
      "process.env.OIDC_CLIENT_ID": JSON.stringify(
        process.env.OIDC_CLIENT_ID || "",
      ),
    }),
    new container.ModuleFederationPlugin({
      name: "angular_remote",
      filename: "remoteEntry.js",
      exposes: {
        "./bridge": "./src/bridge.ts",
        "./oidc": "./src/oidc-init.ts",
      },
    }),
  ],
};
