import { createHash } from 'node:crypto';

import { describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted((): { lookupType: ReturnType<typeof vi.fn> } => ({
  lookupType: vi.fn()
}));

vi.mock('protobufjs', () => ({
  default: {
    loadSync: (): { lookupType: typeof mocks.lookupType } => ({
      lookupType: mocks.lookupType
    })
  }
}));

vi.mock('../src/config', () => ({
  default: {
    PROTO_FILE_PATH: '/fake/InteractWordV2.proto'
  }
}));

import InteractWordDecoder from '../src/service/bilibili/interactWordDecoder';

describe('InteractWordDecoder', (): void => {
  it('decodes base64 protobuf payloads and converts them to JSON', (): void => {
    const decode = vi.fn((): { toJSON: () => { msgType: string } } => ({
      toJSON: (): { msgType: string } => ({ msgType: 'MSG_FOLLOW' })
    }));
    mocks.lookupType.mockReturnValue({ decode });

    const decoder: InteractWordDecoder = new InteractWordDecoder();
    const payload: string = Buffer.from('hello').toString('base64');
    const result: { msgType: string } = decoder.decode(payload) as unknown as {
      msgType: string;
    };

    expect(mocks.lookupType).toHaveBeenCalledWith('InteractWordV2');
    expect(decode).toHaveBeenCalledWith(Buffer.from(payload, 'base64'));
    expect(result).toEqual({ msgType: 'MSG_FOLLOW' });
  });

  it('produces the same input buffer for the same encoded payload', (): void => {
    const decode = vi.fn((): { toJSON: () => Record<string, never> } => ({
      toJSON: (): Record<string, never> => ({})
    }));
    mocks.lookupType.mockReturnValue({ decode });

    const decoder: InteractWordDecoder = new InteractWordDecoder();
    const payload: string = createHash('md5').update('x').digest('base64');
    decoder.decode(payload);

    expect(decode).toHaveBeenCalledWith(Buffer.from(payload, 'base64'));
  });
});
