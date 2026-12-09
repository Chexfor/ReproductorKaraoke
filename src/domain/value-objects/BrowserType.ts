export type BrowserType = 'safari' | 'chrome' | 'brave';

export interface BrowserOption {
  readonly id: BrowserType;
  readonly label: string;
  readonly description: string;
}

export const SUPPORTED_BROWSERS: readonly BrowserOption[] = [
  { id: 'safari', label: 'Safari', description: 'Navegador nativo iOS / enlace web' },
  { id: 'chrome', label: 'Chrome', description: 'Google Chrome móvil' },
  { id: 'brave', label: 'Brave', description: 'Brave Browser móvil' },
] as const;

export function isValidBrowserType(value: string): value is BrowserType {
  return value === 'safari' || value === 'chrome' || value === 'brave';
}

/**
 * Builds a YouTube search URL for a karaoke query.
 * Appends "karaoke" when not already present so results match sing-along tracks.
 */
export function buildYouTubeSearchUrl(rawQuery: string): string {
  const trimmed = rawQuery.trim();
  const normalized = trimmed.toLowerCase().includes('karaoke')
    ? trimmed
    : `${trimmed} karaoke`;
  const encoded = encodeURIComponent(normalized);
  return `https://www.youtube.com/results?search_query=${encoded}`;
}
