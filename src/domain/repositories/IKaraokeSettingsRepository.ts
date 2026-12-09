import { KaraokeSettings } from '../entities/KaraokeSettings';

export interface IKaraokeSettingsRepository {
  get(): Promise<KaraokeSettings>;
  save(settings: KaraokeSettings): Promise<void>;
}
