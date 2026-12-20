import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import showAsciiGradient from '../src/utils/logoUtils';

const mocks = vi.hoisted(
  (): {
    text: ReturnType<typeof vi.fn>;
    gradient: ReturnType<typeof vi.fn>;
  } => ({
    text: vi.fn(),
    gradient: vi.fn((colors: Array<string>) => {
      const gradientFunction: ((str: string) => string) & {
        multiline: (str: string) => string;
      } = Object.assign(
        (str: string): string => `colored[${colors.join('|')}]${str}`,
        {
          multiline: (str: string): string => `ml[${colors.join('|')}]${str}`
        }
      );
      return gradientFunction;
    })
  })
);

vi.mock('figlet', () => ({
  default: {
    text: mocks.text
  }
}));

vi.mock('gradient-string', () => ({
  default: mocks.gradient
}));

describe('logoUtils', (): void => {
  let writeSpy: ReturnType<typeof vi.spyOn>;

  beforeEach((): void => {
    vi.useFakeTimers();
    mocks.text.mockReset();
    mocks.gradient.mockClear();
    writeSpy = vi
      .spyOn(process.stdout, 'write')
      .mockImplementation((): boolean => true);
  });

  afterEach((): void => {
    vi.clearAllTimers();
    vi.useRealTimers();
    writeSpy.mockRestore();
  });

  it('renders each character with animated gradient frames and restores the cursor', async (): Promise<void> => {
    mocks.text.mockImplementation((content: string): Promise<string> =>
      Promise.resolve(`${content}:line1\n${content}:line2`)
    );

    const rendering: Promise<void> = showAsciiGradient('AB', 10, 20, 'Slant');

    expect(writeSpy).toHaveBeenCalledWith('\x1B[2J\x1B[?25l');

    await Promise.resolve();
    await Promise.resolve();
    await vi.advanceTimersByTimeAsync(1000);
    await rendering;

    expect(mocks.text).toHaveBeenNthCalledWith(1, 'A', { font: 'Slant' });
    expect(mocks.text).toHaveBeenNthCalledWith(2, 'AB', { font: 'Slant' });

    expect(mocks.gradient).toHaveBeenCalled();
    expect(mocks.gradient.mock.calls[0][0]).toEqual([
      'red',
      'yellow',
      'green',
      'cyan',
      'blue',
      'magenta'
    ]);

    expect(writeSpy).toHaveBeenCalledWith('\x1B[0;0H');
    expect(writeSpy).toHaveBeenCalledWith(
      'ml[red|yellow|green|cyan|blue|magenta]A:line1\nA:line2'
    );
    expect(writeSpy.mock.calls.at(-1)).toEqual(['\x1B[?25h\n']);
  });

  it('uses default speeds and font when omitted', async (): Promise<void> => {
    mocks.text.mockResolvedValue('X:line');

    const rendering: Promise<void> = showAsciiGradient('X');

    await Promise.resolve();
    await Promise.resolve();
    await vi.advanceTimersByTimeAsync(800);
    await rendering;

    expect(mocks.text).toHaveBeenCalledWith('X', { font: 'Slant' });
    expect(writeSpy.mock.calls.at(-1)).toEqual(['\x1B[?25h\n']);
  });

  it('rejects when figlet throws synchronously', async (): Promise<void> => {
    mocks.text.mockImplementationOnce((): never => {
      throw new Error('figlet failed');
    });

    await expect(showAsciiGradient('A', 10, 20, 'Slant')).rejects.toThrow(
      'figlet failed'
    );

    expect(writeSpy).toHaveBeenCalledWith('\x1B[2J\x1B[?25l');
  });
});
