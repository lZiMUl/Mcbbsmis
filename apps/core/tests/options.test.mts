import { beforeEach, describe, expect, it, vi } from 'vitest';

import OptionsUtils from '../src/utils/options';
import { ELanguage } from '../src/enums/ELanguage';

const mocks = vi.hoisted(
  (): {
    select: ReturnType<typeof vi.fn>;
    input: ReturnType<typeof vi.fn>;
    number: ReturnType<typeof vi.fn>;
    checkbox: ReturnType<typeof vi.fn>;
    confirm: ReturnType<typeof vi.fn>;
    retryBar: ReturnType<typeof vi.fn>;
    stepBar: ReturnType<typeof vi.fn>;
    createLogSeparator: ReturnType<typeof vi.fn>;
    exitWithMessage: ReturnType<typeof vi.fn>;
    translate: ReturnType<typeof vi.fn>;
  } => {
    const retryBar: ReturnType<typeof vi.fn> = vi.fn();
    const stepBar: ReturnType<typeof vi.fn> = vi.fn();
    return {
      select: vi.fn(),
      input: vi.fn(),
      number: vi.fn(),
      checkbox: vi.fn(),
      confirm: vi.fn(),
      retryBar,
      stepBar,
      createLogSeparator: vi.fn((max: number): ReturnType<typeof vi.fn> => {
        return max === 3 ? retryBar : stepBar;
      }),
      exitWithMessage: vi.fn(),
      translate: vi.fn((key: string): string => `T(${key})`)
    };
  }
);

vi.mock('@inquirer/prompts', () => ({
  select: mocks.select,
  input: mocks.input,
  number: mocks.number,
  checkbox: mocks.checkbox,
  confirm: mocks.confirm
}));

vi.mock('../src/config', () => ({
  default: {
    LANGUAGE: {
      translate: mocks.translate
    },
    MESSAGE: {
      FORCE_EXIT: 'force-exit'
    }
  }
}));

vi.mock('../src/utils/base', () => ({
  default: {
    createLogSeparator: mocks.createLogSeparator,
    exitWithMessage: mocks.exitWithMessage
  }
}));

interface IPromptRun {
  language: ELanguage;
  host: string;
  port: number;
  identifier: string;
  roomid: number;
  userid: number;
  username_bili: string;
  username_xbox: string;
  events: Array<string>;
  resourcePack: boolean;
  cross: Array<string>;
  continue: boolean;
}

function queueRun(overrides: Partial<IPromptRun> = {}): IPromptRun {
  const run: IPromptRun = {
    language: ELanguage.ZH_CN,
    host: '127.0.0.1',
    port: 6000,
    identifier: '!',
    roomid: 123456,
    userid: 10001,
    username_bili: 'bili-user',
    username_xbox: 'xbox-user',
    events: ['join', 'gift'],
    resourcePack: true,
    cross: ['geyser'],
    continue: true,
    ...overrides
  };

  mocks.select.mockResolvedValueOnce(run.language);
  mocks.input.mockResolvedValueOnce(run.host);
  mocks.number.mockResolvedValueOnce(run.port);
  mocks.input.mockResolvedValueOnce(run.identifier);
  mocks.number.mockResolvedValueOnce(run.roomid);
  mocks.number.mockResolvedValueOnce(run.userid);
  mocks.input.mockResolvedValueOnce(run.username_bili);
  mocks.input.mockResolvedValueOnce(run.username_xbox);
  mocks.checkbox.mockResolvedValueOnce(run.events);
  mocks.confirm.mockResolvedValueOnce(run.resourcePack);
  mocks.checkbox.mockResolvedValueOnce(run.cross);
  mocks.confirm.mockResolvedValueOnce(run.continue);

  return run;
}

describe('OptionsUtils', (): void => {
  beforeEach((): void => {
    vi.clearAllMocks();
    for (const mock of [
      mocks.select,
      mocks.input,
      mocks.number,
      mocks.checkbox,
      mocks.confirm,
      mocks.retryBar,
      mocks.stepBar,
      mocks.exitWithMessage
    ]) {
      mock.mockReset();
    }
    mocks.translate
      .mockReset()
      .mockImplementation((key: string): string => `T(${key})`);
  });

  it('builds normalized options from all prompts', async (): Promise<void> => {
    queueRun();

    const result: unknown = await OptionsUtils();

    expect(result).toEqual({
      host: '127.0.0.1',
      port: 6000,
      language: ELanguage.ZH_CN,
      identifier: '!',
      roomid: 123456,
      userid: 10001,
      username_bili: 'bili-user',
      username_xbox: 'xbox-user',
      resourcePack: true,
      join: true,
      follow: false,
      share: false,
      view: false,
      online: false,
      like: false,
      danmaku: false,
      gift: true,
      geyser: true,
      floodgate: false
    });

    expect(mocks.select).toHaveBeenCalledWith({
      message: 'Language: ',
      choices: [
        { name: 'English', value: ELanguage.EN_US },
        { name: 'русский язык', value: ELanguage.RU_RU },
        { name: '简体中文', value: ELanguage.ZH_CN },
        { name: '繁體中文', value: ELanguage.ZH_TW },
        { name: '日本語', value: ELanguage.JA_JP },
        { name: 'Français', value: ELanguage.FR_FR },
        { name: 'Deutsch', value: ELanguage.DE_DE }
      ]
    });
    expect(
      mocks.input.mock.calls.map(
        (call: Array<{ message: string }>): string => call[0].message
      )
    ).toEqual([
      'Host: ',
      'Command Identifier: ',
      'BiliBili Username: ',
      'Minecraft Username: '
    ]);
    expect(
      mocks.number.mock.calls.map(
        (call: Array<{ message: string }>): string => call[0].message
      )
    ).toEqual(['Port: ', 'BiliBili Room Number: ', 'BiliBili User ID: ']);
    expect(
      mocks.checkbox.mock.calls.map(
        (call: Array<{ message: string }>): string => call[0].message
      )
    ).toEqual(['Listen Events: ', 'Cross-Platform: ']);
    expect(
      mocks.confirm.mock.calls.map(
        (call: Array<{ message: string }>): string => call[0].message
      )
    ).toEqual(['Enable resource pack support?', 'Continue?']);
    expect(
      mocks.stepBar.mock.calls.map((call: Array<unknown>): unknown => call[0])
    ).toEqual([
      'Choose Language',
      'Next: Configure Host/Port/User',
      'Next: Select Listen Events',
      'Next: Choose whether to enable resource pack support',
      'Next: Choose whether to enable cross-platform support',
      'Final Step: Is the current configuration correct?'
    ]);
    expect(mocks.retryBar).toHaveBeenCalledWith('Retry Bar', 1);
    expect(mocks.exitWithMessage).not.toHaveBeenCalled();
  });

  it('returns all false options when nothing is selected', async (): Promise<void> => {
    queueRun({
      language: ELanguage.EN_US,
      host: '0.0.0.0',
      port: 5700,
      identifier: '$',
      roomid: 9329583,
      userid: 0,
      username_bili: 'lZiMUl',
      username_xbox: 'lZiMUl',
      events: [],
      resourcePack: false,
      cross: []
    });

    const result: unknown = await OptionsUtils();

    expect(result).toEqual({
      host: '0.0.0.0',
      port: 5700,
      language: ELanguage.EN_US,
      identifier: '$',
      roomid: 9329583,
      userid: 0,
      username_bili: 'lZiMUl',
      username_xbox: 'lZiMUl',
      resourcePack: false,
      join: false,
      follow: false,
      share: false,
      view: false,
      online: false,
      like: false,
      danmaku: false,
      gift: false,
      geyser: false,
      floodgate: false
    });
  });

  it('marks every selected listen event and cross-platform choice as true', async (): Promise<void> => {
    queueRun({
      events: [
        'join',
        'follow',
        'share',
        'view',
        'online',
        'like',
        'danmaku',
        'gift'
      ],
      cross: ['geyser', 'floodgate']
    });

    const result: unknown = await OptionsUtils();

    expect(result).toMatchObject({
      join: true,
      follow: true,
      share: true,
      view: true,
      online: true,
      like: true,
      danmaku: true,
      gift: true,
      geyser: true,
      floodgate: true
    });
  });

  it('retries with an incremented attempt when the user declines', async (): Promise<void> => {
    queueRun({
      language: ELanguage.FR_FR,
      events: [],
      resourcePack: false,
      cross: [],
      continue: false
    });
    queueRun({
      language: ELanguage.DE_DE,
      host: '0.0.0.0',
      port: 8080,
      identifier: '$',
      roomid: 777,
      userid: 555,
      username_bili: 'first',
      username_xbox: 'second',
      events: ['like'],
      resourcePack: true,
      cross: ['geyser', 'floodgate'],
      continue: true
    });

    const result: unknown = await OptionsUtils();

    expect(mocks.select).toHaveBeenCalledTimes(2);
    expect(mocks.retryBar.mock.calls).toEqual([
      ['Retry Bar', 1],
      ['Retry Bar', 2]
    ]);
    expect(mocks.stepBar).toHaveBeenCalledTimes(12);
    expect(mocks.exitWithMessage).not.toHaveBeenCalled();
    expect(result).toEqual({
      host: '0.0.0.0',
      port: 8080,
      language: ELanguage.DE_DE,
      identifier: '$',
      roomid: 777,
      userid: 555,
      username_bili: 'first',
      username_xbox: 'second',
      resourcePack: true,
      join: false,
      follow: false,
      share: false,
      view: false,
      online: false,
      like: true,
      danmaku: false,
      gift: false,
      geyser: true,
      floodgate: true
    });
  });

  it('exits with a force exit when a prompt throws', async (): Promise<void> => {
    mocks.select.mockRejectedValueOnce(new Error('cancelled'));

    const result: unknown = await OptionsUtils();

    expect(result).toBeUndefined();
    expect(mocks.exitWithMessage).toHaveBeenCalledTimes(1);
    expect(mocks.exitWithMessage).toHaveBeenCalledWith('force-exit');
  });

  it('reports too many attempts and then force exits on the next failure', async (): Promise<void> => {
    mocks.select.mockRejectedValueOnce(new Error('cancelled'));

    const result: unknown = await OptionsUtils(4);

    expect(result).toBeUndefined();
    expect(mocks.exitWithMessage.mock.calls).toEqual([
      ['Too many failed attempts. Exiting.'],
      ['force-exit']
    ]);
    expect(mocks.retryBar).toHaveBeenCalledWith('Retry Bar', 4);
    expect(mocks.select).toHaveBeenCalledTimes(1);
  });
});
