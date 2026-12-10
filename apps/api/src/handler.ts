import type { Sql } from "postgres";

import {
  handleAdminRequest,
  type AdminHandlerOptions,
} from "./admin/handle.js";
import { suggestAnimalFromPhoto } from "./animal-photo-suggestion.js";
import {
  parseCapabilityHeader,
  requestHasForbiddenQuery,
} from "./capability.js";
import { apiError, statusForError } from "./errors.js";
import type { ApiGateway } from "./gateway.js";
import { handleCommand } from "./handle-command.js";
import { handlePublicGuidance } from "./handle-guidance.js";
import { handleStatus } from "./handle-status.js";
import {
  daysInService,
  normalizeClientAddress,
  type PublicStatsAccess,
} from "./public-stats.js";

import { cleanReportMedia, uploadReportMedia } from "./report-media.js";

export type ApiRequest = Readonly<{
  method: string;
  pathname: string;
  search: string;
  authorization: string | undefined;
  body: unknown;
  origin: string | undefined;
  vercelOidcToken?: string;
  cookie?: string;
  host?: string;
  secFetchSite?: string;
  ifNoneMatch?: string;
  clientAddress?: string;
}>;

export type ApiResponse = Readonly<{
  status: number;
  headers: Readonly<Record<string, string>>;
  body: unknown;
  cookies?: readonly string[];
}>;

export type ApiHandlerOptions = Readonly<{
  gateway: ApiGateway;
  pepper: Buffer;
  now?: () => Date;
  corsOrigin?: string;
  admin?: AdminHandlerOptions;
  sql?: Sql;
  publicStats?: PublicStatsAccess;
}>;

const securityHeaders = {
  "cache-control": "no-store",
  "content-type": "application/json; charset=utf-8",
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
} as const;

const withHeaders = (
  status: number,
  body: unknown,
  corsOrigin: string | undefined,
): ApiResponse => ({
  status,
  headers: {
    ...securityHeaders,
    ...(corsOrigin === undefined
      ? {}
      : { "access-control-allow-origin": corsOrigin }),
  },
  body,
});

const errorResponse = (
  code: Parameters<typeof apiError>[0],
  corsOrigin: string | undefined,
) => withHeaders(statusForError(code), apiError(code), corsOrigin);

export const createApiHandler = (options: ApiHandlerOptions) => {
  const now = options.now ?? (() => new Date());

  return async (request: ApiRequest): Promise<ApiResponse> => {
    const corsOrigin =
      options.corsOrigin !== undefined && request.origin === options.corsOrigin
        ? options.corsOrigin
        : undefined;

    if (request.method === "OPTIONS") {
      return {
        status: 204,
        headers: {
          ...securityHeaders,
          ...(corsOrigin === undefined
            ? {}
            : {
                "access-control-allow-origin": corsOrigin,
                "access-control-allow-headers": "authorization, content-type",
                "access-control-allow-methods": "GET, POST, OPTIONS",
              }),
        },
        body: null,
      };
    }

    if (request.method === "GET" && request.pathname === "/health") {
      return withHeaders(200, { ok: true }, corsOrigin);
    }

    if (request.pathname === "/public/stats") {
      return publicStatsResponse(request, options.publicStats, now());
    }

    if (
      request.method === "GET" &&
      request.pathname === "/media/cleanup" &&
      request.search === "" &&
      options.sql
    ) {
      const cleaned = await cleanReportMedia(
        options.sql,
        request.authorization,
        request.vercelOidcToken,
      );
      return cleaned
        ? withHeaders(200, { ok: true }, undefined)
        : errorResponse("NOT_FOUND", undefined);
    }

    if (
      request.method === "POST" &&
      request.search === "" &&
      options.sql &&
      (request.pathname === "/media/issue" ||
        request.pathname === "/media/confirm" ||
        request.pathname === "/media/suggest-animal")
    ) {
      try {
        const handleMedia =
          request.pathname === "/media/suggest-animal"
            ? suggestAnimalFromPhoto
            : uploadReportMedia;
        const result = await handleMedia(
          request,
          options.sql,
          options.gateway,
          options.pepper,
          now(),
        );
        return withHeaders(
          result.status,
          result.status === 200
            ? { ok: true, value: result.value }
            : { ok: false },
          corsOrigin,
        );
      } catch (error) {
        if (process.env.DATABASE_ENVIRONMENT === "staging") {
          console.warn("Staging media request failed", {
            route: request.pathname,
            errorType:
              error instanceof Error ? error.constructor.name : "unknown",
            hasOidcToken: Boolean(request.vercelOidcToken),
          });
        }
        return withHeaders(503, { ok: false }, corsOrigin);
      }
    }

    if (request.pathname === "/guidance") {
      return handlePublicGuidance(
        request,
        options.sql ?? options.admin?.sql,
        corsOrigin,
      );
    }

    if (
      options.admin !== undefined &&
      (request.pathname === "/admin" || request.pathname.startsWith("/admin/"))
    ) {
      return handleAdminRequest(request, options.admin, now());
    }

    if (
      (request.pathname === "/commands" || request.pathname === "/status") &&
      requestHasForbiddenQuery(request.search)
    ) {
      return errorResponse("INVALID_REQUEST", corsOrigin);
    }

    if (request.method === "GET" && request.pathname === "/status") {
      const capability = parseCapabilityHeader(request.authorization);
      if (!capability.ok) {
        return errorResponse(
          capability.error === "invalid" ? "INVALID_REQUEST" : "NOT_FOUND",
          corsOrigin,
        );
      }

      const body = await handleStatus(
        capability.value,
        options.gateway,
        options.pepper,
        now(),
      );
      return withHeaders(
        body.ok ? 200 : statusForError(body.error.code),
        body,
        corsOrigin,
      );
    }

    if (request.method === "POST" && request.pathname === "/commands") {
      const capability = parseCapabilityHeader(request.authorization);
      if (!capability.ok) {
        return errorResponse(
          capability.error === "invalid" ? "INVALID_REQUEST" : "NOT_FOUND",
          corsOrigin,
        );
      }

      const body = await handleCommand(
        request.body,
        capability.value,
        options.gateway,
        options.pepper,
        now(),
      );
      return withHeaders(
        body.ok ? 200 : statusForError(body.error.code),
        body,
        corsOrigin,
      );
    }

    return errorResponse("NOT_FOUND", corsOrigin);
  };
};

const statsHeaders = {
  "cache-control": "private, no-store",
  "content-type": "application/json; charset=utf-8",
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
} as const;

const publicStatsResponse = async (
  request: ApiRequest,
  access: PublicStatsAccess | undefined,
  now: Date,
): Promise<ApiResponse> => {
  if (
    access === undefined ||
    request.method !== "GET" ||
    request.search !== ""
  ) {
    return { status: 404, headers: statsHeaders, body: apiError("NOT_FOUND") };
  }

  const address = normalizeClientAddress(request.clientAddress);
  if (address === undefined || !access.clients.has(address)) {
    return {
      status: 403,
      headers: statsHeaders,
      body: { ok: false, error: { code: "FORBIDDEN" } },
    };
  }

  const admission = await access.admit(now);
  if (!admission.ok) {
    return {
      status: 429,
      headers: {
        ...statsHeaders,
        "retry-after": String(admission.retryAfterSeconds),
      },
      body: { ok: false, error: { code: "RATE_LIMITED" } },
    };
  }

  const counts = await access.counts();
  return {
    status: 200,
    headers: statsHeaders,
    body: {
      ok: true,
      value: {
        daysInService: daysInService(access.since, now),
        injured: counts.injured,
        stray: counts.stray,
        maltreated: counts.maltreated,
      },
    },
  };
};
