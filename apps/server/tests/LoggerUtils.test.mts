import { describe, expect, it } from 'vitest';

import { LOGGER } from '../src/utils/LoggerUtils';

describe('LoggerUtils', (): void => {
  it('should stay silent under the Vitest environment', (): void => {
    expect(process.env.VITEST).toBeTruthy();
    expect(LOGGER.level).toBe('silent');
  });
});
