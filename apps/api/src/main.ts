import path from "node:path";

import postgres from "postgres";

import {
  assertDatabaseUrlDoesNotOverrideTls,
  createSqlOptions,
  parseCapabilityPepper,
} from "@animal-helper/event-store";

import { loadAdminConfig } from "./admin/config.js";
import { loadApiEnv, loadLocalEnvFiles } from "./env.js";
import { createPostgresGateway } from "./gateway.js";
import {
  createPublicStatsAccess,
  loadPublicStatsConfig,
} from "./public-stats.js";
import { createHttpServer } from "./server.js";

loadLocalEnvFiles(path.resolve(import.meta.dirname, "../../.."));

const env = loadApiEnv(process.env);
assertDatabaseUrlDoesNotOverrideTls(env.databaseUrl);
const sql = postgres(env.databaseUrl, createSqlOptions(process.env));
const admin = loadAdminConfig(process.env);
const publicStats = loadPublicStatsConfig(process.env);
const server = createHttpServer({
  gateway: createPostgresGateway(sql),
  pepper: parseCapabilityPepper(env.capabilityPepper),
  sql,
  ...(env.corsOrigin === undefined ? {} : { corsOrigin: env.corsOrigin }),
  ...(admin === undefined ? {} : { admin: { sql, config: admin } }),
  ...(publicStats === undefined
    ? {}
    : { publicStats: createPublicStatsAccess(sql, publicStats) }),
});

server.on("error", (error) => {
  console.error(error);
  void sql.end().finally(() => process.exit(1));
});

server.listen(env.port, env.host, () => {
  console.log(`API listening on http://${env.host}:${env.port}`);
});

const shutdown = () => {
  server.close(() => {
    void sql.end().finally(() => process.exit(0));
  });
};

process.on("SIGTERM", shutdown);
if (process.env.ANIMAL_HELPER_MANAGED === "1") {
  process.on("SIGINT", () => undefined);
} else {
  process.on("SIGINT", shutdown);
}
