import { SongRequest } from '../entities/SongRequest';

export interface ISongQueueRepository {
  getAll(): Promise<SongRequest[]>;
  getById(id: string): Promise<SongRequest | null>;
  save(song: SongRequest): Promise<void>;
  saveMany(songs: SongRequest[]): Promise<void>;
  delete(id: string): Promise<void>;
  clear(scope: 'played' | 'all'): Promise<void>;
}
