/**
 * Options for registering a plugin send or listen interceptor.
 */
export interface IInterceptorOptions {
  /**
   * Numeric priority; higher values run first. Defaults to 0. Interceptors
   * with the same priority run in registration order.
   */
  priority?: number;
}
