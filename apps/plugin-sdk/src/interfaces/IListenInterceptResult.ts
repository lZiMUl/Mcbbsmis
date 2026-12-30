export type IListenInterceptResult =
  { cancel: true; data?: string } | { cancel?: false; data?: unknown };
