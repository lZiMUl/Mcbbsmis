import type { IKeywordTrigger } from './IKeywordTrigger';

export interface IKeywordMatcher {
  match(content: string): IKeywordTrigger[];
}
