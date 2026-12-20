import { faker } from '@faker-js/faker';

export function createSubscribePacket(eventName: string): string {
  return JSON.stringify({
    body: {
      eventName
    },
    header: {
      requestId: faker.string.uuid(),
      messagePurpose: 'subscribe',
      version: 1,
      messageType: 'commandRequest'
    }
  });
}

export function createCommandPacket(
  commandLine: string,
  requestId: string
): string {
  return JSON.stringify({
    body: {
      origin: {
        type: 'player'
      },
      commandLine,
      version: 1
    },
    header: {
      requestId,
      messagePurpose: 'commandRequest',
      version: 1,
      messageType: 'commandRequest'
    }
  });
}
