import AsyncStorage from '@react-native-async-storage/async-storage';
import { ClientCooldown } from '../../domain/entities/ClientCooldown';
import { ICooldownRepository } from '../../domain/repositories/ICooldownRepository';

const STORAGE_KEY = '@reproductor_karaoke/client_cooldown_v1';

export class AsyncStorageCooldownRepository implements ICooldownRepository {
  public async get(): Promise<ClientCooldown> {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return ClientCooldown.empty();
    }
    try {
      const parsed = JSON.parse(raw) as { lastEnqueuedAt: number | null };
      return ClientCooldown.rehydrate(
        typeof parsed.lastEnqueuedAt === 'number' ? parsed.lastEnqueuedAt : null
      );
    } catch {
      return ClientCooldown.empty();
    }
  }

  public async save(cooldown: ClientCooldown): Promise<void> {
    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ lastEnqueuedAt: cooldown.getLastEnqueuedAt() })
    );
  }
}
