import { Linking, Platform } from 'react-native';
import { BrowserLaunchResult, IBrowserLauncher } from '../../domain/services/IBrowserLauncher';
import { BrowserType } from '../../domain/value-objects/BrowserType';

/**
 * Resolves platform-specific deep-link URLs for Safari, Chrome, and Brave,
 * falling back to standard HTTPS Linking if the requested browser is unavailable.
 */
export class ExpoBrowserLauncher implements IBrowserLauncher {
  private buildBrowserTargetUrls(httpsUrl: string, browser: BrowserType): string[] {
    const withoutScheme = httpsUrl.replace(/^https?:\/\//i, '');

    if (browser === 'chrome') {
      if (Platform.OS === 'ios') {
        return [`googlechromes://${withoutScheme}`, `googlechrome://${withoutScheme}`];
      }
      if (Platform.OS === 'android') {
        return [
          `googlechrome://navigate?url=${encodeURIComponent(httpsUrl)}`,
          `intent://${withoutScheme}#Intent;scheme=https;package=com.android.chrome;end`,
        ];
      }
      return [httpsUrl];
    }

    if (browser === 'brave') {
      if (Platform.OS === 'ios') {
        return [`brave://open-url?url=${encodeURIComponent(httpsUrl)}`];
      }
      if (Platform.OS === 'android') {
        return [
          `brave://open-url?url=${encodeURIComponent(httpsUrl)}`,
          `intent://${withoutScheme}#Intent;scheme=https;package=com.brave.browser;end`,
        ];
      }
      return [httpsUrl];
    }

    // Safari
    if (Platform.OS === 'ios') {
      return [`x-safari-https://${withoutScheme}`, httpsUrl];
    }
    return [httpsUrl];
  }

  public async openYouTubeSearch(url: string, browser: BrowserType): Promise<BrowserLaunchResult> {
    const candidates = this.buildBrowserTargetUrls(url, browser);

    for (const candidate of candidates) {
      try {
        const supported = await Linking.canOpenURL(candidate);
        if (supported) {
          await Linking.openURL(candidate);
          return {
            launched: true,
            browserUsed: browser,
            url: candidate,
            fallbackUsed: false,
            message: `Búsqueda abierta en ${browser.toUpperCase()}.`,
          };
        }
      } catch {
        // Try next candidate or fallback
      }
    }

    try {
      await Linking.openURL(url);
      return {
        launched: true,
        browserUsed: 'default',
        url,
        fallbackUsed: browser !== 'safari',
        message:
          browser === 'safari'
            ? 'Búsqueda abierta en el navegador del sistema.'
            : `${browser.toUpperCase()} no está disponible; se abrió en el navegador predeterminado.`,
      };
    } catch {
      return {
        launched: false,
        browserUsed: 'default',
        url,
        fallbackUsed: true,
        message: 'No se pudo abrir ningún navegador en este dispositivo.',
      };
    }
  }
}
