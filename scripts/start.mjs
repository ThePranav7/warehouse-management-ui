import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const viteEntrypoint = path.join(root, "node_modules", "vite", "bin", "vite.js");
const host = process.env.HOST || "127.0.0.1";
const port = process.env.PORT || "3000";
const child = spawn(
  process.execPath,
  [viteEntrypoint, "--host", host, "--port", port, "--strictPort"],
  { cwd: root, stdio: "inherit", env: process.env },
);

child.on("exit", (code) => {
  process.exitCode = code ?? 1;
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}

