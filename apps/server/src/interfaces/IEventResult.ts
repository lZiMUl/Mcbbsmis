import type { IEventResultBody } from './IEventResultBody';
import type { IEventResultHeader } from './IEventResultHeader';

export interface IEventResult {
  body: IEventResultBody;
  header: IEventResultHeader;
}
