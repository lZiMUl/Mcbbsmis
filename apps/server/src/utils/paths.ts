import { homedir } from 'node:os';
import { join } from 'node:path';

export const USER_HOME_PATH: string = homedir();
export const CONFIG_ROOT_PATH: string = join(
  USER_HOME_PATH,
  '.config',
  'mcbbsmis'
);
export const PROFILES_DIR_PATH: string = join(CONFIG_ROOT_PATH, 'profiles');
