import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypeScript,
  globalIgnores([
    ".next/**",
    "apps/client/**",
    "packages/shared-types/**",
    "tests/domain.test.ts",
    "target/**",
    "node_modules/**",
    "next-env.d.ts",
  ]),
]);
