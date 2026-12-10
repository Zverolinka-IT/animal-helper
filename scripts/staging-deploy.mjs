import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const branch = spawnSync("git", ["branch", "--show-current"], {
  cwd: root,
  encoding: "utf8",
}).stdout?.trim();
if (branch !== "staging")
  throw new Error("Deploy staging from the staging branch.");
const {
  STAGING_VERCEL_TEAM: team,
  STAGING_VERCEL_ORG_ID: orgId,
  STAGING_VERCEL_PROJECT_ID: projectId,
  STAGING_ORIGIN: origin,
  VERCEL_TOKEN: token,
} = process.env;

if (
  !team ||
  !orgId?.startsWith("team_") ||
  !projectId?.startsWith("prj_") ||
  [
    "prj_2HPlygOSpKsjW8fT4gqpTs43oj5j",
    "prj_viUkftKnVubqHxV3BOv48eCJw7dE",
  ].includes(projectId)
) {
  throw new Error("Specify a Vercel team and a project dedicated to staging.");
}
const stagingUrl = origin ? new URL(origin) : undefined;
if (
  !stagingUrl ||
  stagingUrl.protocol !== "https:" ||
  stagingUrl.origin !== origin ||
  [
    "app.zverolinka.sk",
    "animal-helper-admin.vercel.app",
    "animal-helper-customer.vercel.app",
  ].includes(stagingUrl.hostname)
) {
  throw new Error("Specify a separate HTTPS origin for staging.");
}

function run(command, args, cwd = root) {
  const result = spawnSync(command, args, { cwd, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error(
      `${command} exited with code ${result.status ?? "unknown"}.`,
    );
}

const workspace = mkdtempSync(path.join(tmpdir(), "animal-helper-staging-"));
try {
  const archive = path.join(workspace, "source.tar");
  run("git", ["archive", "--output", archive, "HEAD"]);
  const source = path.join(workspace, "source");
  mkdirSync(source);
  run("tar", ["-xf", archive, "-C", source]);

  mkdirSync(path.join(source, ".vercel"));
  writeFileSync(
    path.join(source, ".vercel/project.json"),
    JSON.stringify({ orgId, projectId }),
  );

  const vercel = ["dlx", "vercel@68.6.0"];
  const auth = token ? ["--token", token] : [];
  run(
    "pnpm",
    [
      ...vercel,
      "deploy",
      "--environment=staging",
      "--scope",
      team,
      "--yes",
      ...auth,
    ],
    source,
  );
  const health = new URL("/health", stagingUrl);
  const publicResponse = await globalThis.fetch(health, {
    redirect: "manual",
    signal: globalThis.AbortSignal.timeout(15_000),
  });
  const redirect = publicResponse.headers.get("location");
  const redirectsToVercelSignIn =
    publicResponse.status === 302 &&
    redirect !== null &&
    new URL(redirect, health).origin === "https://vercel.com" &&
    new URL(redirect, health).pathname === "/sso-api";
  if (publicResponse.status !== 401 && !redirectsToVercelSignIn) {
    throw new Error(
      `The staging origin must require Vercel Authentication. Received HTTP ${publicResponse.status}.`,
    );
  }
  run(
    "pnpm",
    [
      ...vercel,
      "curl",
      health.href,
      "--scope",
      team,
      ...auth,
      "--",
      "--silent",
      "--show-error",
      "--fail",
      "--max-time",
      "25",
    ],
    source,
  );
} finally {
  rmSync(workspace, { recursive: true, force: true });
}
