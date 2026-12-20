import { describe, expect, it } from 'vitest';

import {
  createCommandPacket,
  createSubscribePacket
} from '../src/service/minecraft/packetFactory';

describe('packetFactory', (): void => {
  it('creates a subscribe packet with the expected header and body', (): void => {
    const packet: {
      body: { eventName: string };
      header: {
        requestId: string;
        messagePurpose: string;
        version: number;
        messageType: string;
      };
    } = JSON.parse(createSubscribePacket('PlayerMessage'));

    expect(packet.body).toEqual({ eventName: 'PlayerMessage' });
    expect(packet.header.requestId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    );
    expect(packet.header.messagePurpose).toBe('subscribe');
    expect(packet.header.version).toBe(1);
    expect(packet.header.messageType).toBe('commandRequest');
  });

  it('creates a command packet with the supplied request id and command line', (): void => {
    const packet: {
      body: {
        origin: { type: string };
        commandLine: string;
        version: number;
      };
      header: {
        requestId: string;
        messagePurpose: string;
        version: number;
        messageType: string;
      };
    } = JSON.parse(createCommandPacket('/say hi', 'req-1'));

    expect(packet.body).toEqual({
      origin: { type: 'player' },
      commandLine: '/say hi',
      version: 1
    });
    expect(packet.header).toEqual({
      requestId: 'req-1',
      messagePurpose: 'commandRequest',
      version: 1,
      messageType: 'commandRequest'
    });
  });
});
