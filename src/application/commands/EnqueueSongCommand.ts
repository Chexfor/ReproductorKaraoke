import { SongRequest } from '../../domain/entities/SongRequest';
import { ICooldownRepository } from '../../domain/repositories/ICooldownRepository';
import { IKaraokeSettingsRepository } from '../../domain/repositories/IKaraokeSettingsRepository';
import { ISongQueueRepository } from '../../domain/repositories/ISongQueueRepository';
import { BrowserLaunchResult, IBrowserLauncher } from '../../domain/services/IBrowserLauncher';
import { BrowserType } from '../../domain/value-objects/BrowserType';
import { BaseCommand, ICommandHandler } from '../cqrs/Bus';
import { SongDto, generateSongId, toSongDto } from '../dtos/KaraokeDtos';

export interface EnqueueSongResult {
  readonly song: SongDto;
  readonly launchResult?: BrowserLaunchResult;
}

export class EnqueueSongCommand extends BaseCommand<EnqueueSongResult> {
  public readonly type = 'EnqueueSongCommand';

  constructor(
    public readonly payload: {
      title: string;
      artist?: string;
      requestedBy?: string;
      launchInBrowser?: boolean;
      browserOverride?: BrowserType;
    }
  ) {
    super();
  }
}

/**
 * Enforces the client cooldown policy, creates a SongRequest, and optionally opens YouTube.
 */
export class EnqueueSongHandler implements ICommandHandler<EnqueueSongCommand, EnqueueSongResult> {
  constructor(
    private readonly songRepo: ISongQueueRepository,
    private readonly settingsRepo: IKaraokeSettingsRepository,
    private readonly cooldownRepo: ICooldownRepository,
    private readonly browserLauncher: IBrowserLauncher
  ) {}

  public async execute(command: EnqueueSongCommand): Promise<EnqueueSongResult> {
    const now = Date.now();
    const [settings, cooldown, existing] = await Promise.all([
      this.settingsRepo.get(),
      this.cooldownRepo.get(),
      this.songRepo.getAll(),
    ]);

    cooldown.assertCanEnqueue(settings.cooldownSeconds, now);

    const maxOrder = existing.reduce((max, item) => Math.max(max, item.order), -1);
    const song = SongRequest.create({
      id: generateSongId(),
      title: command.payload.title,
      artist: command.payload.artist,
      requestedBy: command.payload.requestedBy,
      order: maxOrder + 1,
      now,
    });

    await this.songRepo.save(song);
    cooldown.recordEnqueue(now);
    await this.cooldownRepo.save(cooldown);

    let launchResult: BrowserLaunchResult | undefined;
    if (command.payload.launchInBrowser) {
      const targetBrowser = command.payload.browserOverride ?? settings.preferredBrowser;
      launchResult = await this.browserLauncher.openYouTubeSearch(song.youtubeUrl, targetBrowser);
    }

    return {
      song: toSongDto(song),
      launchResult,
    };
  }
}
