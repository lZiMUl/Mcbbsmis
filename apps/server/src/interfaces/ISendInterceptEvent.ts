import type { TSendTarget } from '../types/TSendTarget';

export interface ISendInterceptEvent {
  target: TSendTarget;
  content: string;
}
