import { BrowserType } from '../value-objects/BrowserType';

export interface BrowserLaunchResult {
  readonly launched: boolean;
  readonly browserUsed: BrowserType | 'default';
  readonly url: string;
  readonly fallbackUsed: boolean;
  readonly message: string;
}

export interface IBrowserLauncher {
  openYouTubeSearch(url: string, browser: BrowserType): Promise<BrowserLaunchResult>;
}
