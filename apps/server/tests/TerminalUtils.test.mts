import { describe, expect, it } from 'vitest';

import {
  canPromptUser,
  isInteractiveTerminal,
  isTurboManaged
} from '../src/utils/terminalUtils';

function createStream(isTTY: boolean | undefined): NodeJS.ReadStream {
  return { isTTY } as unknown as NodeJS.ReadStream;
}

function createEnv(turboHash?: string): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {};

  if (turboHash !== void 0) {
    env.TURBO_HASH = turboHash;
  }

  return env;
}

describe('TerminalUtils', (): void => {
  describe('isInteractiveTerminal', (): void => {
    it('returns true when stdin and stdout are both TTY', (): void => {
      expect(
        isInteractiveTerminal(createStream(true), createStream(true))
      ).toBe(true);
    });

    it('returns false when stdin is not a TTY', (): void => {
      expect(
        isInteractiveTerminal(createStream(false), createStream(true))
      ).toBe(false);
    });

    it('returns false when stdout is not a TTY', (): void => {
      expect(
        isInteractiveTerminal(createStream(true), createStream(false))
      ).toBe(false);
    });

    it('returns false when isTTY is missing', (): void => {
      expect(
        isInteractiveTerminal(createStream(void 0), createStream(true))
      ).toBe(false);
      expect(
        isInteractiveTerminal(createStream(true), createStream(void 0))
      ).toBe(false);
    });
  });

  describe('isTurboManaged', (): void => {
    it('returns true when TURBO_HASH is set', (): void => {
      expect(isTurboManaged(createEnv('abc123'))).toBe(true);
    });

    it('returns false when TURBO_HASH is empty', (): void => {
      expect(isTurboManaged(createEnv(''))).toBe(false);
    });

    it('returns false when TURBO_HASH is missing', (): void => {
      expect(isTurboManaged(createEnv())).toBe(false);
    });
  });

  describe('canPromptUser', (): void => {
    it('returns true in an interactive terminal outside Turbo', (): void => {
      expect(
        canPromptUser(createStream(true), createStream(true), createEnv())
      ).toBe(true);
    });

    it('returns false inside a Turbo task even on a TTY', (): void => {
      expect(
        canPromptUser(
          createStream(true),
          createStream(true),
          createEnv('abc123')
        )
      ).toBe(false);
    });

    it('returns false without an interactive terminal', (): void => {
      expect(
        canPromptUser(createStream(false), createStream(true), createEnv())
      ).toBe(false);
    });
  });
});
