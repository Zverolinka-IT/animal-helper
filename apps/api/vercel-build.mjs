import { spawn } from "node:child_process";

const run = (command, args, env = process.env) =>
  new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: "inherit", env });
    child.once("error", reject);
    child.once("exit", (code) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(`${command} exited with code ${code ?? "unknown"}.`));
    });
  });

const staging = process.env.DATABASE_ENVIRONMENT === "staging";
if (
  process.env.VERCEL === "1" &&
  (staging !== (process.env.VERCEL_TARGET_ENV === "staging") ||
    (staging && process.env.VERCEL_ENV === "production"))
) {
  throw new Error("Staging builds require the staging Vercel environment.");
}

await run("pnpm", [
  "--filter",
  "@animal-helper/backoffice",
  "build",
  ...(staging ? ["--base=/backoffice/"] : []),
]);
await run("rm", ["-rf", "static"]);
await run("mkdir", ["-p", "static", "dist"]);
if (staging) {
  await run("pnpm", ["--filter", "@animal-helper/customer", "build"], {
    ...process.env,
    VITE_ANIMAL_HELPER_STAGING: "1",
    VITE_GOOGLE_MAPS_API_KEY: process.env.STAGING_GOOGLE_MAPS_API_KEY ?? "",
  });
  await run("cp", ["-R", "../customer/dist/.", "static/"]);
  await run("mkdir", ["-p", "static/backoffice"]);
  await run("cp", ["-R", "../backoffice/dist/.", "static/backoffice/"]);
} else {
  await run("cp", ["-R", "../backoffice/dist/.", "static/"]);
}
await run("pnpm", [
  "exec",
  "esbuild",
  "src/vercel-entry.ts",
  "--bundle",
  "--platform=node",
  "--format=esm",
  "--target=node24",
  "--outfile=dist/vercel-entry.mjs",
  "--external:postgres",
  "--external:@vercel/blob",
  "--external:sharp",
  "--external:@simplewebauthn/server",
]);

// Apply migrations before the deployment starts serving its matching database.
if (
  process.env.VERCEL_ENV === "production" ||
  (staging && process.env.VERCEL_TARGET_ENV === "staging")
) {
  if (
    (!staging && process.env.DATABASE_ENVIRONMENT !== "production") ||
    process.env.DATABASE_SSL_MODE !== "verify" ||
    !process.env.DATABASE_MIGRATION_URL
  ) {
    throw new Error("Hosted migrations require a direct URL and verified TLS.");
  }
  await run("pnpm", ["--workspace-root", "db:migrate"]);
}
