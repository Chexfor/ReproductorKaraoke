export type SongStatus = 'queued' | 'playing' | 'played';

export function isValidSongStatus(value: string): value is SongStatus {
  return value === 'queued' || value === 'playing' || value === 'played';
}
