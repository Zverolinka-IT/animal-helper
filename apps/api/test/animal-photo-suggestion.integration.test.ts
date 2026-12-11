import { randomBytes, randomUUID } from "node:crypto";
import path from "node:path";

import {
  applyCheckoutLocalEnvironment,
  applyMigrations,
  createSqlOptions,
  defaultMigrationsDirectory,
  ensureIntegrationDatabase,
  hashCapability,
  replaceDatabaseName,
  resolveIntegrationDatabaseUrl,
} from "@animal-helper/event-store";
import postgres, { type Sql } from "postgres";
import sharp from "sharp";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { serveFetch } from "../src/fetch-handler.js";
import { createPostgresGateway } from "../src/gateway.js";
import { createApiHandler } from "../src/handler.js";

applyCheckoutLocalEnvironment(
  path.resolve(import.meta.dirname, "../../.."),
  process.env,
);
const base = resolveIntegrationDatabaseUrl(process.env);
const env = {
  ...process.env,
  DATABASE_TEST_URL: base
    ? replaceDatabaseName(base, "animal_helper_photo_test", "DATABASE_TEST_URL")
    : undefined,
};

describe.skipIf(!base)("animal photo suggestion endpoint", () => {
  const pepper = randomBytes(32);
  const provider = vi.fn<typeof fetch>();
  const dogAnswer = {
    name: "animal_kind",
    type: "choice",
    choice: "domestic_dog",
    confidence: 0.91,
  };
  let sql: Sql;
  let handle: ReturnType<typeof createApiHandler>;
  let jpeg: string;

  beforeAll(async () => {
    const url = await ensureIntegrationDatabase(env);
    if (!url) throw new Error("loopback test database required");
    sql = postgres(url, createSqlOptions(env, { max: 4 }));
    await applyMigrations(sql, defaultMigrationsDirectory);
    handle = createApiHandler({
      gateway: createPostgresGateway(sql),
      pepper,
      sql,
    });
    jpeg = (
      await sharp({
        create: { width: 20, height: 10, channels: 3, background: "tan" },
      })
        .withExif({ IFD0: { Artist: "test metadata" } })
        .jpeg()
        .toBuffer()
    ).toString("base64");
  });
  afterEach(() => {
    provider.mockReset();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  afterAll(() => sql.end());

  async function draft() {
    const streamId = randomUUID();
    const secret = randomBytes(32);
    await sql`insert into ah.streams (stream_id) values (${streamId})`;
    await sql`
      insert into ah.capabilities (stream_id, capability_hash)
      values (${streamId}, ${hashCapability(secret, pepper)})
    `;
    return {
      streamId,
      authorization: `Capability ${secret.toString("base64url")}`,
    };
  }

  function request(
    authorization: string,
    body = { jpeg, kindKeys: ["domestic_dog"] },
  ) {
    return serveFetch(
      handle,
      new Request("https://animal-helper.test/media/suggest-animal", {
        method: "POST",
        headers: { authorization, "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
    );
  }

  function enable() {
    vi.stubEnv("ANIMAL_PHOTO_SUGGESTION_ENABLED", "1");
    vi.stubEnv("AI_GATEWAY_API_KEY", "test-token");
    vi.stubGlobal("fetch", provider);
  }

  it("sends a metadata-free JPEG with fixed choices and returns only the supported key", async () => {
    enable();
    provider.mockResolvedValueOnce(Response.json({ answers: [dogAnswer] }));
    const { authorization } = await draft();
    const response = await request(authorization, {
      jpeg,
      kindKeys: [
        "domestic_dog",
        "domestic_dog",
        "a0145",
        "exotic_exotic_lizard",
        "bird_gull",
        "a0113",
        "wild_wildcat",
        "wild_weasel",
        "not-a-catalogue-key",
      ],
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({
      ok: true,
      value: { kindKey: "domestic_dog" },
    });
    expect(provider).toHaveBeenCalledOnce();
    const [url, options] = provider.mock.calls[0] ?? [];
    expect(url).toBe("https://eu.ai-gateway.vercel.sh/v1/decisions");
    expect(options?.headers).toMatchObject({
      authorization: "Bearer test-token",
    });
    if (typeof options?.body !== "string") throw new Error("Missing JSON body");
    const payload = JSON.parse(options.body) as {
      input: { content: { image_url: string }[] }[];
      questions: {
        instructions: string;
        choices: { value: string; description: string }[];
      }[];
    };
    expect(payload).toMatchObject({
      model: "openai/gpt-6-luna-decisions",
      questions: [
        {
          choices: [
            { value: "domestic_dog" },
            { value: "a0145" },
            { value: "exotic_exotic_lizard" },
            { value: "bird_gull" },
            { value: "a0113" },
            { value: "wild_wildcat" },
            { value: "wild_weasel" },
            { value: "unknown" },
          ],
        },
      ],
      providerOptions: {
        gateway: {
          only: ["openai"],
          zeroDataRetention: true,
          disallowPromptTraining: true,
          inferenceRegion: { scope: "zone", geoRegion: "eu" },
        },
      },
    });
    const descriptions = new Map(
      payload.questions[0]?.choices.map(({ value, description }) => [
        value,
        description,
      ]),
    );
    expect(descriptions.get("exotic_exotic_lizard")).toContain(
      "bearded dragon",
    );
    expect(descriptions.get("bird_gull")).toContain("seagull");
    expect(descriptions.get("a0113")).toContain("capercaillie");
    expect(descriptions.get("wild_wildcat")).toContain("Felis silvestris");
    expect(descriptions.get("wild_weasel")).toContain("weasel");
    const question = payload.questions[0];
    expect(question?.instructions).toContain("Use a broad catalogue entry");
    expect(question?.choices[1]?.description).toContain("common wild lizard");
    expect(question?.choices[2]?.description).toContain("exotic pet");
    const imageUrl = payload.input[0]?.content[0]?.image_url;
    const base64 = imageUrl?.split(",")[1];
    if (!base64) throw new Error("Missing JPEG data");
    const metadata = await sharp(Buffer.from(base64, "base64")).metadata();
    expect(metadata).toMatchObject({ format: "jpeg", width: 20, height: 10 });
    expect(metadata.exif).toBeUndefined();
  });

  it("requires an enabled feature, writable draft capability, and valid photo", async () => {
    enable();
    const { streamId, authorization } = await draft();
    vi.stubEnv("ANIMAL_PHOTO_SUGGESTION_ENABLED", "0");
    expect((await request(authorization)).status).toBe(404);
    vi.stubEnv("ANIMAL_PHOTO_SUGGESTION_ENABLED", "1");
    expect((await request("")).status).toBe(404);
    expect(
      (
        await request(authorization, {
          jpeg: "YWJj",
          kindKeys: ["domestic_dog"],
        })
      ).status,
    ).toBe(400);
    await sql`update ah.capabilities set mutation_allowed = false where stream_id = ${streamId}`;
    expect((await request(authorization)).status).toBe(404);
    expect(provider).not.toHaveBeenCalled();
  });

  it("enforces a shared limit across staging drafts", async () => {
    enable();
    vi.stubEnv("DATABASE_ENVIRONMENT", "staging");
    const used = await draft();
    await sql`update ah.streams set animal_photo_suggestion_attempts = 30 where stream_id = ${used.streamId}`;
    const { authorization } = await draft();
    expect((await request(authorization)).status).toBe(429);
    expect(provider).not.toHaveBeenCalled();
  });

  it("abstains on doubtful answers and enforces the same attempt limit across concurrent requests", async () => {
    enable();
    provider.mockResolvedValueOnce(
      Response.json({ answers: [{ ...dogAnswer, confidence: 0.4 }] }),
    );
    provider.mockResolvedValueOnce(
      Response.json({ answers: [{ ...dogAnswer, choice: "domestic_cat" }] }),
    );
    provider.mockImplementation(() =>
      Promise.resolve(Response.json({ answers: [dogAnswer] })),
    );
    const { authorization } = await draft();
    for (let index = 0; index < 2; index++) {
      expect(await (await request(authorization)).json()).toEqual({
        ok: true,
        value: { kindKey: null },
      });
    }
    const requests = await Promise.all(
      Array.from({ length: 5 }, () => request(authorization)),
    );
    expect(requests.map((response) => response.status).sort()).toEqual([
      200, 200, 200, 200, 429,
    ]);
    expect(provider).toHaveBeenCalledTimes(6);
  });
});
