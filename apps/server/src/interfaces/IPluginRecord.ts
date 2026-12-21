import type { EPluginStatus } from '../enums/EPluginStatus';
import type { IPluginDescriptor } from './IPluginDescriptor';

export interface IPluginRecord extends IPluginDescriptor {
  status: EPluginStatus;
  error: string | null;
}
