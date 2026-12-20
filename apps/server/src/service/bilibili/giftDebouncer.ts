import { createHash } from 'node:crypto';

import type { ISendGift } from '../../interfaces/ISendGift';
import type { TGiftDebounceHandler } from '../../types/TGiftDebounceHandler';
import BaseUnit from '../../utils/baseUtils';

class GiftDebouncer {
  private static readonly handlers: Map<string, TGiftDebounceHandler | number> =
    new Map<string, TGiftDebounceHandler | number>();

  public debounce<T extends ISendGift>(
    cb: ({ uname, action, giftName, num }: T) => void,
    { uname, action, giftName, num }: T
  ): void {
    const key: string = createHash('MD5')
      .update(`${uname}|${action}|${giftName}|${num}`)
      .digest('hex');
    if (!GiftDebouncer.handlers.has(key)) {
      GiftDebouncer.handlers.set(
        key,
        BaseUnit.debounce<ISendGift>(
          ({ uname, action, giftName }: ISendGift): void => {
            const numValue: TGiftDebounceHandler | number | undefined =
              GiftDebouncer.handlers.get(`${key}num`);
            cb({
              uname,
              action,
              giftName,
              num: typeof numValue === 'number' ? numValue : 0
            } as T);

            GiftDebouncer.handlers.delete(key);
            GiftDebouncer.handlers.delete(`${key}num`);
          },
          1.2
        )
      );
    }
    const currentNum: TGiftDebounceHandler | number | undefined =
      GiftDebouncer.handlers.get(`${key}num`);
    GiftDebouncer.handlers.set(
      `${key}num`,
      (typeof currentNum === 'number' ? currentNum : 0) + num
    );
    const handler: TGiftDebounceHandler | number | undefined =
      GiftDebouncer.handlers.get(key);
    if (typeof handler === 'function') {
      handler({ uname, action, giftName, num });
    }
  }
}

export default GiftDebouncer;
