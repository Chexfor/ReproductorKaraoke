import { SongRequest, SongRequestProps } from '../../domain/entities/SongRequest';
import { BrowserType } from '../../domain/value-objects/BrowserType';

export type SongDto = SongRequestProps;

export interface KaraokeSettingsDto {
  readonly cooldownSeconds: number;
  readonly preferredBrowser: BrowserType;
  readonly updatedAt: number;
}

export function toSongDto(entity: SongRequest): SongDto {
  return entity.toPrimitives();
}

export function generateSongId(): string {
  return `song_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
