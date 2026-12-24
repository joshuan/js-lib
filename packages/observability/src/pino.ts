import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { LevelWithSilent, Logger } from 'pino';
import type { AuditEvents, CallContext } from './index.js';

const ROUTE_LITERAL = /^[a-z][a-z-]{0,23}$/;
const OPAQUE_SEGMENT = ':x';
const REQUEST_HEADERS = ['content-type', 'content-length', 'user-agent', 'origin'] as const;
const RESPONSE_HEADERS = ['content-type', 'content-length', 'retry-after'] as const;

/**
 * Drops the query and everything in the path that is not a word of a route. Without `segments` a
 * word is guessed by its shape, so an identifier made of lowercase letters stays; with `segments`
 * only the listed ones do.
 */
export function routeShapedUrl(url: string, segments?: ReadonlySet<string>): string {
  const queryAt = url.indexOf('?');
  const path = queryAt === -1 ? url : url.slice(0, queryAt);
  return path
    .split('/')
    .map((segment) =>
      segment === '' || (segments?.has(segment) ?? ROUTE_LITERAL.test(segment))
        ? segment
        : OPAQUE_SEGMENT,
    )
    .join('/');
}

type SerializedRequest = {
  readonly id?: string | number;
  readonly method?: string;
  readonly url?: string;
  readonly headers: Record<string, string | string[] | undefined>;
  readonly remoteAddress?: string;
  readonly remotePort?: number;
};

type SerializedResponse = {
  readonly statusCode?: number;
  readonly headers: Record<string, string | string[] | number | undefined>;
};

export function serializeRequest(request: SerializedRequest, segments?: ReadonlySet<string>) {
  const headers: Record<string, string | string[]> = {};
  for (const name of REQUEST_HEADERS) {
    const value = request.headers[name];
    if (value !== undefined) headers[name] = value;
  }
  return {
    id: request.id,
    method: request.method,
    url: routeShapedUrl(request.url ?? '', segments),
    headers,
    remoteAddress: request.remoteAddress,
    remotePort: request.remotePort,
  };
}

export function serializeResponse(response: SerializedResponse) {
  const headers: Record<string, string | string[] | number> = {};
  for (const name of RESPONSE_HEADERS) {
    const value = response.headers[name];
    if (value !== undefined) headers[name] = value;
  }
  return { statusCode: response.statusCode, headers };
}

export type RequestLoggerOptions = {
  readonly level: string;
  readonly development?: boolean;
  readonly prettyTarget?: string;
  /** Every literal path segment of the application's routes; any other one is logged as `:x`. */
  readonly routeSegments?: readonly string[];
  /** Full paths, such as a health check's, whose answers below 400 are not logged. */
  readonly quietPaths?: readonly string[];
  /** The level of a request's line by its status; a response that broke off is an `error`. */
  readonly levelForStatus?: (statusCode: number) => LevelWithSilent;
};

type LoggedRequest = IncomingMessage & { readonly originalUrl?: string };

export type PinoHttpOptions = {
  readonly level: string;
  readonly genReqId: (request: IncomingMessage, response: ServerResponse) => string;
  readonly serializers: {
    readonly req: (request: SerializedRequest) => ReturnType<typeof serializeRequest>;
    readonly res: typeof serializeResponse;
  };
  readonly customLogLevel?: (
    request: LoggedRequest,
    response: ServerResponse,
    error?: Error,
  ) => LevelWithSilent;
  readonly transport?: { readonly target: string };
};

export function buildPinoHttpOptions(options: RequestLoggerOptions): PinoHttpOptions {
  const segments =
    options.routeSegments === undefined ? undefined : new Set<string>(options.routeSegments);
  const base: PinoHttpOptions = {
    level: options.level,
    genReqId: (_request: IncomingMessage, response: ServerResponse): string => {
      const id = randomUUID();
      response.setHeader('X-Request-Id', id);
      return id;
    },
    serializers: {
      req: (request) => serializeRequest(request, segments),
      res: serializeResponse,
    },
    ...(options.quietPaths === undefined && options.levelForStatus === undefined
      ? {}
      : { customLogLevel: logLevel(options) }),
  };
  return options.development === true
    ? {
        ...base,
        transport: { target: options.prettyTarget ?? 'pino-pretty' },
      }
    : base;
}

function logLevel(options: RequestLoggerOptions): NonNullable<PinoHttpOptions['customLogLevel']> {
  const quietPaths = new Set(options.quietPaths);
  return (request, response, error) => {
    if (error !== undefined) return options.levelForStatus === undefined ? 'info' : 'error';
    // Express rewrites `url` below a mount point and keeps the full one in `originalUrl`.
    const path = (request.originalUrl ?? request.url ?? '').split('?', 1)[0] ?? '';
    if (response.statusCode < 400 && quietPaths.has(path)) return 'silent';
    return options.levelForStatus?.(response.statusCode) ?? 'info';
  };
}

export class PinoAuditEvents<
  TEvent extends { readonly event: string },
> implements AuditEvents<TEvent> {
  constructor(
    private readonly logger: Logger,
    private readonly context: CallContext,
    private readonly serialize: (event: TEvent) => Readonly<Record<string, unknown>>,
  ) {}

  record(event: TEvent): void {
    this.logger.info(
      { ...this.serialize(event), event: event.event, requestId: this.context.current },
      `security.${event.event}`,
    );
  }
}
