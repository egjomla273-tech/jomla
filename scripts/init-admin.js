#!/usr/bin/env node

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { spawnSync } = require("node:child_process");

const result = spawnSync(
  process.execPath,
  [
    require.resolve("tsx/cli"),
    require.resolve("./init-admin.mjs"),
    ...process.argv.slice(2),
  ],
  { stdio: "inherit" },
);

if (result.error) {
  console.error("Could not start administrator initialization.");
  process.exitCode = 1;
} else {
  process.exitCode = result.status ?? 1;
}
