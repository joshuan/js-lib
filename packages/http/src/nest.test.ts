import 'reflect-metadata';
import { Logger, type ArgumentsHost } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiErrorMapper } from './index.js';
import { DomainExceptionFilter, type DomainExceptionFilterOptions } from './nest.js';

class NoMapping extends ApiErrorMapper {
  map(): null {
    return null;
  }
}

describe('DomainExceptionFilter', () => {
  const exception = new Error('boom');

  afterEach(() => vi.restoreAllMocks());

  function handle(request: object, options?: DomainExceptionFilterOptions) {
    const logged = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    const json = vi.fn();
    const status = vi.fn(() => ({ json }));
    const host = {
      switchToHttp: () => ({ getRequest: () => request, getResponse: () => ({ status }) }),
    } as unknown as ArgumentsHost;
    new DomainExceptionFilter(new NoMapping(), options).catch(exception, host);
    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({
      error: { code: 'INTERNAL', message: 'Internal server error', details: null },
    });
    return logged;
  }

  it('names the request of an unhandled exception', () => {
    expect(handle({ id: 'request-1' }).mock.calls).toEqual([
      ['Unhandled exception (request request-1)', exception],
    ]);
    expect(handle({}).mock.calls.at(-1)).toEqual(['Unhandled exception', exception]);
  });

  it('leaves the record to the application when it reports for itself', () => {
    const report = vi.fn();
    const request = { id: 7 };
    expect(handle(request, { report })).not.toHaveBeenCalled();
    expect(report.mock.calls).toEqual([[{ exception, requestId: '7', request }]]);
  });
});
