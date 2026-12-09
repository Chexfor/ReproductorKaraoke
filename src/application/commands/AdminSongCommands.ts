import { SongRequest } from '../../domain/entities/SongRequest';
import { SongNotFoundError } from '../../domain/errors/DomainError';
import { IKaraokeSettingsRepository } from '../../domain/repositories/IKaraokeSettingsRepository';
import { ISongQueueRepository } from '../../domain/repositories/ISongQueueRepository';
import { BrowserLaunchResult, IBrowserLauncher } from '../../domain/services/IBrowserLauncher';
import { BrowserType } from '../../domain/value-objects/BrowserType';
import { SongStatus } from '../../domain/value-objects/SongStatus';
import { BaseCommand, ICommandHandler } from '../cqrs/Bus';
import { SongDto, generateSongId, toSongDto } from '../dtos/KaraokeDtos';

export class CreateAdminSongCommand extends BaseCommand<SongDto> {
  public readonly type = 'CreateAdminSongCommand';

  constructor(
    public readonly payload: {
      title: string;
      artist?: string;
      requestedBy?: string;
    }
  ) {
    super();
  }
}

export class CreateAdminSongHandler implements ICommandHandler<CreateAdminSongCommand, SongDto> {
  constructor(private readonly songRepo: ISongQueueRepository) {}

  public async execute(command: CreateAdminSongCommand): Promise<SongDto> {
    const existing = await this.songRepo.getAll();
    const maxOrder = existing.reduce((max, item) => Math.max(max, item.order), -1);

    const song = SongRequest.create({
      id: generateSongId(),
      title: command.payload.title,
      artist: command.payload.artist,
      requestedBy: command.payload.requestedBy?.trim() || 'Admin',
      order: maxOrder + 1,
    });

    await this.songRepo.save(song);
    return toSongDto(song);
  }
}

export class UpdateSongCommand extends BaseCommand<SongDto> {
  public readonly type = 'UpdateSongCommand';

  constructor(
    public readonly payload: {
      id: string;
      title?: string;
      artist?: string;
      requestedBy?: string;
      youtubeQuery?: string;
      status?: SongStatus;
    }
  ) {
    super();
  }
}

export class UpdateSongHandler implements ICommandHandler<UpdateSongCommand, SongDto> {
  constructor(private readonly songRepo: ISongQueueRepository) {}

  public async execute(command: UpdateSongCommand): Promise<SongDto> {
    const song = await this.songRepo.getById(command.payload.id);
    if (!song) {
      throw new SongNotFoundError(command.payload.id);
    }

    song.update({
      title: command.payload.title,
      artist: command.payload.artist,
      requestedBy: command.payload.requestedBy,
      youtubeQuery: command.payload.youtubeQuery,
      status: command.payload.status,
    });

    await this.songRepo.save(song);
    return toSongDto(song);
  }
}

export class DeleteSongCommand extends BaseCommand<void> {
  public readonly type = 'DeleteSongCommand';

  constructor(public readonly songId: string) {
    super();
  }
}

export class DeleteSongHandler implements ICommandHandler<DeleteSongCommand, void> {
  constructor(private readonly songRepo: ISongQueueRepository) {}

  public async execute(command: DeleteSongCommand): Promise<void> {
    const existing = await this.songRepo.getById(command.songId);
    if (!existing) {
      throw new SongNotFoundError(command.songId);
    }
    await this.songRepo.delete(command.songId);
  }
}

export class ReorderSongCommand extends BaseCommand<void> {
  public readonly type = 'ReorderSongCommand';

  constructor(
    public readonly payload: {
      songId: string;
      direction: 'up' | 'down';
    }
  ) {
    super();
  }
}

export class ReorderSongHandler implements ICommandHandler<ReorderSongCommand, void> {
  constructor(private readonly songRepo: ISongQueueRepository) {}

  public async execute(command: ReorderSongCommand): Promise<void> {
    const songs = (await this.songRepo.getAll()).sort((a, b) => a.order - b.order);
    const index = songs.findIndex((s) => s.id === command.payload.songId);
    if (index === -1) {
      throw new SongNotFoundError(command.payload.songId);
    }

    const targetIndex = command.payload.direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= songs.length) {
      return;
    }

    const current = songs[index];
    const neighbor = songs[targetIndex];
    const currentOrder = current.order;
    current.setOrder(neighbor.order);
    neighbor.setOrder(currentOrder);

    await this.songRepo.saveMany([current, neighbor]);
  }
}

export class ClearQueueCommand extends BaseCommand<void> {
  public readonly type = 'ClearQueueCommand';

  constructor(public readonly scope: 'played' | 'all') {
    super();
  }
}

export class ClearQueueHandler implements ICommandHandler<ClearQueueCommand, void> {
  constructor(private readonly songRepo: ISongQueueRepository) {}

  public async execute(command: ClearQueueCommand): Promise<void> {
    await this.songRepo.clear(command.scope);
  }
}

export class LaunchSongInBrowserCommand extends BaseCommand<BrowserLaunchResult> {
  public readonly type = 'LaunchSongInBrowserCommand';

  constructor(
    public readonly payload: {
      songId: string;
      browserOverride?: BrowserType;
      markAsPlaying?: boolean;
    }
  ) {
    super();
  }
}

export class LaunchSongInBrowserHandler
  implements ICommandHandler<LaunchSongInBrowserCommand, BrowserLaunchResult>
{
  constructor(
    private readonly songRepo: ISongQueueRepository,
    private readonly settingsRepo: IKaraokeSettingsRepository,
    private readonly browserLauncher: IBrowserLauncher
  ) {}

  public async execute(command: LaunchSongInBrowserCommand): Promise<BrowserLaunchResult> {
    const [song, settings] = await Promise.all([
      this.songRepo.getById(command.payload.songId),
      this.settingsRepo.get(),
    ]);

    if (!song) {
      throw new SongNotFoundError(command.payload.songId);
    }

    const browser = command.payload.browserOverride ?? settings.preferredBrowser;
    const result = await this.browserLauncher.openYouTubeSearch(song.youtubeUrl, browser);

    if (command.payload.markAsPlaying && song.status === 'queued') {
      song.changeStatus('playing');
      await this.songRepo.save(song);
    }

    return result;
  }
}
