import { createServer, type RequestListener } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Writable } from 'node:stream';
import express from 'express';
import { pinoHttp } from 'pino-http';
import { describe, expect, it } from 'vitest';
import { AsyncCallContext, correlationHeaders } from './index.js';
import {
  buildPinoHttpOptions,
  routeShapedUrl,
  serializeRequest,
  serializeResponse,
  type RequestLoggerOptions,
} from './pino.js';

describe('AsyncCallContext', () => {
  it('keeps concurrent request identifiers apart', async () => {
    const context = new AsyncCallContext();
    const values = await Promise.all([
      context.run('one', async () => {
        await Promise.resolve();
        return { current: context.current, headers: correlationHeaders() };
      }),
      context.run('two', async () => {
        await Promise.resolve();
        return { current: context.current, headers: correlationHeaders() };
      }),
    ]);
    expect(values).toEqual([
      { current: 'one', headers: { 'X-Request-Id': 'one' } },
      { current: 'two', headers: { 'X-Request-Id': 'two' } },
    ]);
    expect(context.current).toBeNull();
  });
});

describe('safe Pino serializers', () => {
  it('removes queries, identifiers, and token-shaped path segments', () => {
    expect(routeShapedUrl('/api/invites/kL9f_2Ez.4Qp7Vw8xYz?q=private')).toBe('/api/invites/:x');
    expect(routeShapedUrl('/api/documents/550e8400-e29b-41d4-a716-446655440000')).toBe(
      '/api/documents/:x',
    );
  });

  it('retains only allow-listed request headers', () => {
    expect(
      serializeRequest({
        id: 'id',
        method: 'GET',
        url: '/api/me',
        headers: {
          cookie: 'sid=secret',
          authorization: 'Bearer secret',
          origin: 'https://app.example',
          referer: 'https://app.example/reset/token',
        },
      }),
    ).toEqual({
      id: 'id',
      method: 'GET',
      url: '/api/me',
      headers: { origin: 'https://app.example' },
      remoteAddress: undefined,
      remotePort: undefined,
    });
  });

  it('drops set-cookie, location, and content-disposition responses', () => {
    expect(
      serializeResponse({
        statusCode: 302,
        headers: {
          location: 'https://bucket.example/presigned-secret',
          'set-cookie': 'sid=secret',
          'content-disposition': 'attachment; filename=private.pdf',
          'content-length': 42,
        },
      }),
    ).toEqual({ statusCode: 302, headers: { 'content-length': 42 } });
  });
});

describe('request log', () => {
  it('hides a word-shaped identifier when the route segments are listed', async () => {
    const options = { routeSegments: ['api', 'users', 'v1'] };
    expect(await requestLog(['/api/users/alice?q=1', '/api/v1/users'], options)).toEqual([
      { level: 'info', url: '/api/users/:x', status: 200 },
      { level: 'info', url: '/api/v1/users', status: 200 },
    ]);
  });

  it('keeps guessing by shape and logging everything at info by default', async () => {
    expect(await requestLog(['/api/users/alice', '/api/health', '/api/fail/503'], {})).toEqual([
      { level: 'info', url: '/api/users/alice', status: 200 },
      { level: 'info', url: '/api/health', status: 200 },
      { level: 'info', url: '/api/fail/:x', status: 503 },
    ]);
  });

  it('leaves out good answers of quiet paths and nothing else', async () => {
    const paths = ['/api/health?verbose=1', '/api/health/deep', '/api/fail/503'];
    expect(await requestLog(paths, { quietPaths: ['/api/health', '/api/fail/503'] })).toMatchObject(
      [
        { level: 'info', url: '/api/health/deep' },
        { level: 'info', status: 503 },
      ],
    );
  });

  it('takes the level from the response status', async () => {
    const levelForStatus = (status: number) =>
      status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info';
    expect(
      await requestLog(['/api/users', '/api/fail/404', '/api/fail/500'], { levelForStatus }),
    ).toMatchObject([
      { level: 'info', status: 200 },
      { level: 'warn', status: 404 },
      { level: 'error', status: 500 },
    ]);
  });
});

/** Sends the requests through a logger mounted below `/api` and returns the lines it wrote. */
async function requestLog(paths: readonly string[], options: Omit<RequestLoggerOptions, 'level'>) {
  const lines: Array<{ level: string; url: string; status: number }> = [];
  const levels: Record<number, string> = { 30: 'info', 40: 'warn', 50: 'error' };
  const sink = new Writable({
    write(chunk: Buffer, _encoding, done) {
      const line = JSON.parse(chunk.toString('utf8'));
      lines.push({
        level: levels[line.level] ?? 'other',
        url: line.req.url,
        status: line.res.statusCode,
      });
      done();
    },
  });
  const app = express();
  app.use('/api', pinoHttp(buildPinoHttpOptions({ level: 'info', ...options }), sink));
  app.get('/api/fail/:status', (request, response) => {
    response.status(Number(request.params.status)).end();
  });
  app.use((_request, response) => {
    response.end();
  });
  const server = createServer(app as RequestListener);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  for (const path of paths) await (await fetch(`http://127.0.0.1:${port}${path}`)).text();
  await new Promise((resolve) => server.close(resolve));
  return lines;
}
