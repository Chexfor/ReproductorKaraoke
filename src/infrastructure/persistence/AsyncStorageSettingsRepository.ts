import AsyncStorage from '@react-native-async-storage/async-storage';
import { KaraokeSettings, KaraokeSettingsProps } from '../../domain/entities/KaraokeSettings';
import { IKaraokeSettingsRepository } from '../../domain/repositories/IKaraokeSettingsRepository';

const STORAGE_KEY = '@reproductor_karaoke/settings_v1';

export class AsyncStorageSettingsRepository implements IKaraokeSettingsRepository {
  public async get(): Promise<KaraokeSettings> {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const defaults = KaraokeSettings.createDefault();
      await this.save(defaults);
      return defaults;
    }
    try {
      const parsed = JSON.parse(raw) as KaraokeSettingsProps;
      return KaraokeSettings.rehydrate(parsed);
    } catch {
      return KaraokeSettings.createDefault();
    }
  }

  public async save(settings: KaraokeSettings): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(settings.toPrimitives()));
  }
}
