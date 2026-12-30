import type { ISendGift } from '../interfaces/ISendGift';

export type TGiftDebounceHandler = (
  data: ISendGift,
  suppressed: boolean,
  override?: string
) => void;
