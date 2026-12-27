import type { Instrumentation } from 'next';
import { afterEach, describe, expect, it, vi } from 'vitest';

const loggerMocks = vi.hoisted(
  (): {
    LOGGER: {
      info: ReturnType<typeof vi.fn>;
      error: ReturnType<typeof vi.fn>;
    };
  } => ({
    LOGGER: {
      info: vi.fn(),
      error: vi.fn()
    }
  })
);

vi.mock(
  '../src/utils/loggerUtils',
  (): { LOGGER: typeof loggerMocks.LOGGER } => ({
    LOGGER: loggerMocks.LOGGER
  })
);

import I18nUtils from '../src/utils/i18nUtils';
import { onRequestError, register } from '../src/instrumentation';

afterEach((): void => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe('instrumentation', (): void => {
  describe('register', (): void => {
    it('should return without logging when not on the node runtime', async (): Promise<void> => {
      vi.stubEnv('NEXT_RUNTIME', 'edge');

      await register();

      expect(loggerMocks.LOGGER.info).not.toHaveBeenCalled();
    });

    it('should return without logging during the production build phase', async (): Promise<void> => {
      vi.stubEnv('NEXT_RUNTIME', 'nodejs');
      vi.stubEnv('NEXT_PHASE', 'phase-production-build');

      await register();

      expect(loggerMocks.LOGGER.info).not.toHaveBeenCalled();
    });

    it('should log startup on the node runtime outside the production build', async (): Promise<void> => {
      vi.stubEnv('NEXT_RUNTIME', 'nodejs');
      vi.stubEnv('NEXT_PHASE', 'phase-production-server');

      await register();

      expect(loggerMocks.LOGGER.info).toHaveBeenCalledTimes(1);
      expect(loggerMocks.LOGGER.info).toHaveBeenCalledWith(I18nUtils.translate('#100'));
    });
  });

  describe('onRequestError', (): void => {
    it('should return without logging when not on the node runtime', async (): Promise<void> => {
      vi.stubEnv('NEXT_RUNTIME', 'edge');
      const error: Error = new Error('boom');

      await onRequestError(
        error,
        {
          path: '/api/config',
          method: 'GET'
        } as unknown as Parameters<Instrumentation.onRequestError>[1],
        {
          routerKind: 'App Router',
          routePath: '/api/config',
          routeType: 'route'
        } as unknown as Parameters<Instrumentation.onRequestError>[2]
      );

      expect(loggerMocks.LOGGER.error).not.toHaveBeenCalled();
    });

    it('should log request error details on the node runtime', async (): Promise<void> => {
      vi.stubEnv('NEXT_RUNTIME', 'nodejs');
      const error: Error = new Error('boom');
      const request: Parameters<Instrumentation.onRequestError>[1] = {
        path: '/api/config',
        method: 'GET'
      } as unknown as Parameters<Instrumentation.onRequestError>[1];
      const context: Parameters<Instrumentation.onRequestError>[2] = {
        routerKind: 'App Router',
        routePath: '/api/config',
        routeType: 'route'
      } as unknown as Parameters<Instrumentation.onRequestError>[2];

      await onRequestError(error, request, context);

      expect(loggerMocks.LOGGER.error).toHaveBeenCalledTimes(1);
      expect(loggerMocks.LOGGER.error).toHaveBeenCalledWith(
        {
          err: error,
          request: {
            path: '/api/config',
            method: 'GET'
          },
          context: {
            routerKind: 'App Router',
            routePath: '/api/config',
            routeType: 'route'
          }
        },
        I18nUtils.translate('#101')
      );
    });
  });
});
