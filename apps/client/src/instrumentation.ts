import type { Instrumentation } from 'next';

export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== 'nodejs') {
    return;
  }
  if (process.env.NEXT_PHASE === 'phase-production-build') {
    return;
  }

  const { LOGGER } = await import('./utils/loggerUtils');
  const I18nUtils: typeof import('./utils/i18nUtils').default = (
    await import('./utils/i18nUtils')
  ).default;
  LOGGER.info(I18nUtils.translate('#100'));
}

export const onRequestError: Instrumentation.onRequestError = async (
  error: unknown,
  request: Parameters<Instrumentation.onRequestError>[1],
  context: Parameters<Instrumentation.onRequestError>[2]
): Promise<void> => {
  if (process.env.NEXT_RUNTIME !== 'nodejs') {
    return;
  }

  const { LOGGER } = await import('./utils/loggerUtils');
  const I18nUtils: typeof import('./utils/i18nUtils').default = (
    await import('./utils/i18nUtils')
  ).default;
  LOGGER.error(
    {
      err: error,
      request: {
        path: request.path,
        method: request.method
      },
      context: {
        routerKind: context.routerKind,
        routePath: context.routePath,
        routeType: context.routeType
      }
    },
    I18nUtils.translate('#101')
  );
};
