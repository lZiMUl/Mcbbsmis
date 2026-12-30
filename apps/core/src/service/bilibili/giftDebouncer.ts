import { createHash } from 'node:crypto';

import type { ISendGift } from '../../interfaces/ISendGift';
import type { TGiftDebounceHandler } from '../../types/TGiftDebounceHandler';
import BaseUnit from '../../utils/base';

class GiftDebouncer {
  private static readonly handlers: Map<
    string,
    TGiftDebounceHandler | number | boolean
  > = new Map<string, TGiftDebounceHandler | number | boolean>();

  public debounce<T extends ISendGift>(
    cb: (data: T, suppressed: boolean) => void,
    { uname, action, giftName, num }: T,
    suppressed: boolean = false
  ): void {
    const key: string = createHash('MD5')
      .update(`${uname}|${action}|${giftName}|${num}`)
      .digest('hex');
    if (!GiftDebouncer.handlers.has(key)) {
      GiftDebouncer.handlers.set(
        key,
        BaseUnit.debounce<ISendGift>(
          ({ uname, action, giftName }: ISendGift): void => {
            const numValue:
              TGiftDebounceHandler | number | boolean | undefined =
              GiftDebouncer.handlers.get(`${key}num`);
            const suppressedValue:
              TGiftDebounceHandler | number | boolean | undefined =
              GiftDebouncer.handlers.get(`${key}suppressed`);
            cb(
              {
                uname,
                action,
                giftName,
                num: typeof numValue === 'number' ? numValue : 0
              } as T,
              typeof suppressedValue === 'boolean' ? suppressedValue : false
            );

            GiftDebouncer.handlers.delete(key);
            GiftDebouncer.handlers.delete(`${key}num`);
            GiftDebouncer.handlers.delete(`${key}suppressed`);
          },
          1.2
        )
      );
    }
    const currentNum: TGiftDebounceHandler | number | boolean | undefined =
      GiftDebouncer.handlers.get(`${key}num`);
    GiftDebouncer.handlers.set(
      `${key}num`,
      (typeof currentNum === 'number' ? currentNum : 0) + num
    );
    const currentSuppressed:
      TGiftDebounceHandler | number | boolean | undefined =
      GiftDebouncer.handlers.get(`${key}suppressed`);
    GiftDebouncer.handlers.set(
      `${key}suppressed`,
      typeof currentSuppressed === 'boolean'
        ? currentSuppressed && suppressed
        : suppressed
    );
    const handler: TGiftDebounceHandler | number | boolean | undefined =
      GiftDebouncer.handlers.get(key);
    if (typeof handler === 'function') {
      handler({ uname, action, giftName, num }, suppressed);
    }
  }
}

export default GiftDebouncer;
