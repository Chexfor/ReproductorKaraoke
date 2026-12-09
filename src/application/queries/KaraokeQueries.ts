import { CooldownStatus } from '../../domain/entities/ClientCooldown';
import { ICooldownRepository } from '../../domain/repositories/ICooldownRepository';
import { IKaraokeSettingsRepository } from '../../domain/repositories/IKaraokeSettingsRepository';
import { ISongQueueRepository } from '../../domain/repositories/ISongQueueRepository';
import { SongStatus } from '../../domain/value-objects/SongStatus';
import { BaseQuery, IQueryHandler } from '../cqrs/Bus';
import { KaraokeSettingsDto, SongDto, toSongDto } from '../dtos/KaraokeDtos';

export class GetQueueQuery extends BaseQuery<SongDto[]> {
  public readonly type = 'GetQueueQuery';

  constructor(
    public readonly filter?: {
      status?: SongStatus | 'all';
      search?: string;
    }
  ) {
    super();
  }
}

export class GetQueueHandler implements IQueryHandler<GetQueueQuery, SongDto[]> {
  constructor(private readonly songRepo: ISongQueueRepository) {}

  public async execute(query: GetQueueQuery): Promise<SongDto[]> {
    const songs = await this.songRepo.getAll();
    const statusFilter = query.filter?.status ?? 'all';
    const searchTerm = (query.filter?.search ?? '').trim().toLowerCase();

    return songs
      .sort((a, b) => a.order - b.order)
      .filter((song) => {
        if (statusFilter !== 'all' && song.status !== statusFilter) {
          return false;
        }
        if (!searchTerm) {
          return true;
        }
        return (
          song.title.toLowerCase().includes(searchTerm) ||
          song.artist.toLowerCase().includes(searchTerm) ||
          song.requestedBy.toLowerCase().includes(searchTerm)
        );
      })
      .map(toSongDto);
  }
}

export class GetClientCooldownStatusQuery extends BaseQuery<CooldownStatus> {
  public readonly type = 'GetClientCooldownStatusQuery';
}

export class GetClientCooldownStatusHandler
  implements IQueryHandler<GetClientCooldownStatusQuery, CooldownStatus>
{
  constructor(
    private readonly settingsRepo: IKaraokeSettingsRepository,
    private readonly cooldownRepo: ICooldownRepository
  ) {}

  public async execute(): Promise<CooldownStatus> {
    const [settings, cooldown] = await Promise.all([
      this.settingsRepo.get(),
      this.cooldownRepo.get(),
    ]);
    return cooldown.getStatus(settings.cooldownSeconds);
  }
}

export class GetSettingsQuery extends BaseQuery<KaraokeSettingsDto> {
  public readonly type = 'GetSettingsQuery';
}

export class GetSettingsHandler
  implements IQueryHandler<GetSettingsQuery, KaraokeSettingsDto>
{
  constructor(private readonly settingsRepo: IKaraokeSettingsRepository) {}

  public async execute(): Promise<KaraokeSettingsDto> {
    const settings = await this.settingsRepo.get();
    return {
      cooldownSeconds: settings.cooldownSeconds,
      preferredBrowser: settings.preferredBrowser,
      updatedAt: settings.updatedAt,
    };
  }
}

export class VerifyAdminPinQuery extends BaseQuery<boolean> {
  public readonly type = 'VerifyAdminPinQuery';

  constructor(public readonly pin: string) {
    super();
  }
}

export class VerifyAdminPinHandler implements IQueryHandler<VerifyAdminPinQuery, boolean> {
  constructor(private readonly settingsRepo: IKaraokeSettingsRepository) {}

  public async execute(query: VerifyAdminPinQuery): Promise<boolean> {
    const settings = await this.settingsRepo.get();
    return settings.verifyPin(query.pin);
  }
}
