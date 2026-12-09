import AsyncStorage from '@react-native-async-storage/async-storage';
import { SongRequest, SongRequestProps } from '../../domain/entities/SongRequest';
import { ISongQueueRepository } from '../../domain/repositories/ISongQueueRepository';

const STORAGE_KEY = '@reproductor_karaoke/queue_v1';

export class AsyncStorageSongQueueRepository implements ISongQueueRepository {
  private async readRaw(): Promise<SongRequestProps[]> {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    try {
      const parsed = JSON.parse(raw) as SongRequestProps[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private async writeRaw(items: SongRequestProps[]): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }

  public async getAll(): Promise<SongRequest[]> {
    const items = await this.readRaw();
    return items.map((item) => SongRequest.rehydrate(item));
  }

  public async getById(id: string): Promise<SongRequest | null> {
    const items = await this.readRaw();
    const found = items.find((item) => item.id === id);
    return found ? SongRequest.rehydrate(found) : null;
  }

  public async save(song: SongRequest): Promise<void> {
    const items = await this.readRaw();
    const dto = song.toPrimitives();
    const index = items.findIndex((item) => item.id === dto.id);
    if (index >= 0) {
      items[index] = dto;
    } else {
      items.push(dto);
    }
    await this.writeRaw(items);
  }

  public async saveMany(songs: SongRequest[]): Promise<void> {
    const items = await this.readRaw();
    const map = new Map<string, SongRequestProps>(items.map((i) => [i.id, i]));
    for (const song of songs) {
      const dto = song.toPrimitives();
      map.set(dto.id, dto);
    }
    await this.writeRaw(Array.from(map.values()));
  }

  public async delete(id: string): Promise<void> {
    const items = await this.readRaw();
    const filtered = items.filter((item) => item.id !== id);
    await this.writeRaw(filtered);
  }

  public async clear(scope: 'played' | 'all'): Promise<void> {
    if (scope === 'all') {
      await this.writeRaw([]);
      return;
    }
    const items = await this.readRaw();
    await this.writeRaw(items.filter((item) => item.status !== 'played'));
  }
}
