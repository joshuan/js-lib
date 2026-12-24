import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Module } from '@nestjs/common';
import express from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  bootstrapNextNest,
  wireNextNest,
  wireNextNestStack,
  type NestApplicationLike,
} from './index.js';

describe('wireNextNestStack', () => {
  it('keeps the framework-independent middleware order around Nest init', async () => {
    const events: string[] = [];
    const nest: NestApplicationLike = {
      setGlobalPrefix(prefix) {
        events.push(`prefix:${prefix}`);
      },
      async init() {
        events.push('nest:init');
      },
    };
    const mount = {
      disablePoweredBy: () => events.push('disable'),
      root: (middleware: string) => events.push(`root:${middleware}`),
      api: (prefix: string, middleware: string) => events.push(`api:${prefix}:${middleware}`),
      apiError: (prefix: string, middleware: string) =>
        events.push(`api-error:${prefix}:${middleware}`),
      error: (middleware: string) => events.push(`error:${middleware}`),
    };

    await wireNextNestStack(nest, mount, {
      rootMiddleware: ['headers'],
      pageDispatcher: 'next',
      apiMiddleware: ['logger'],
      bodyMiddleware: ['json'],
      afterBodyErrorMiddleware: ['json-errors'],
      afterBodyMiddleware: ['parse-errors'],
      unknownRoute: 'not-found',
      errorMiddleware: ['errors'],
    });

    expect(events).toEqual([
      'prefix:api',
      'disable',
      'root:headers',
      'root:next',
      'api:/api:logger',
      'api:/api:json',
      'api-error:/api:json-errors',
      'api:/api:parse-errors',
      'nest:init',
      'api:/api:not-found',
      'error:errors',
    ]);
  });
});

describe('wireNextNest', () => {
  it('dispatches pages before Nest and leaves unknown API routes as JSON', async () => {
    const server = express();
    const events: string[] = [];
    const nest: NestApplicationLike = {
      setGlobalPrefix(prefix) {
        events.push(`prefix:${prefix}`);
      },
      async init() {
        events.push('nest:init');
        server.get('/api/health', (_req, res) => res.json({ data: { status: 'ok' } }));
      },
    };
    await wireNextNest(
      server,
      nest,
      (_req, response) => {
        events.push('next');
        response.status(200).send('page');
      },
      {
        rootMiddleware: [
          (_req, response, next) => {
            response.setHeader('X-Root-Middleware', 'yes');
            next();
          },
        ],
      },
    );

    const page = await request(server).get('/settings');
    expect(page.text).toBe('page');
    expect(page.headers['x-root-middleware']).toBe('yes');
    expect((await request(server).get('/api/health')).body).toEqual({ data: { status: 'ok' } });
    const missing = await request(server).get('/api/missing');
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('NOT_FOUND');
    expect(events.slice(0, 2)).toEqual(['prefix:api', 'nest:init']);
  });

  it('skips body parsing only for declared raw routes', async () => {
    const server = express();
    const nest: NestApplicationLike = {
      setGlobalPrefix() {},
      async init() {
        server.post('/api/json', (req, res) => res.json({ data: req.body }));
        server.post('/api/raw', (req, res) => {
          let bytes = 0;
          req.on('data', (chunk: Buffer) => {
            bytes += chunk.length;
          });
          req.on('end', () => res.json({ data: { bytes } }));
        });
      },
    };
    await wireNextNest(server, nest, () => {}, {
      bodyParsers: { skip: (req) => req.path === '/raw' },
    });
    expect((await request(server).post('/api/json').send({ value: 1 })).body).toEqual({
      data: { value: 1 },
    });
    expect(
      (
        await request(server)
          .post('/api/raw')
          .set('Content-Type', 'application/octet-stream')
          .send('abc')
      ).body,
    ).toEqual({ data: { bytes: 3 } });
  });
});

describe('bootstrapNextNest', () => {
  class RootModule {}
  Module({})(RootModule);
  const directories: string[] = [];

  afterEach(async () => {
    vi.restoreAllMocks();
    await Promise.all(directories.splice(0).map((path) => rm(path, { recursive: true })));
  });

  /** Starts the bootstrap in an application whose `next` answers with the options it was given. */
  async function nextOptions(quiet?: boolean): Promise<unknown> {
    const directory = await mkdtemp(join(tmpdir(), 'joshuan-next-nest-'));
    directories.push(directory);
    await mkdir(join(directory, 'node_modules/next'), { recursive: true });
    await writeFile(join(directory, 'package.json'), '{}');
    await writeFile(
      join(directory, 'node_modules/next/index.js'),
      `module.exports = (options) => ({
        prepare: async () => {},
        getRequestHandler: () => (_request, response) => response.json(options),
        close: async () => {},
      });`,
    );
    vi.spyOn(process, 'cwd').mockReturnValue(directory);
    const application = await bootstrapNextNest({
      rootModule: RootModule,
      dev: false,
      port: 0,
      directory: '/application',
      nestOptions: { logger: false },
      ...(quiet === undefined ? {} : { quiet }),
    });
    const response = await request(application.listener).get('/');
    await application.close();
    return response.body;
  }

  it('passes quiet to the Next server only when the application sets it', async () => {
    expect(await nextOptions(true)).toEqual({ dev: false, dir: '/application', quiet: true });
    expect(await nextOptions()).toEqual({ dev: false, dir: '/application' });
  });
});
