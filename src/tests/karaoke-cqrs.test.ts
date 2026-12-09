/// <reference types="node" />
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CreateAdminSongCommand,
  CreateAdminSongHandler,
  DeleteSongCommand,
  DeleteSongHandler,
  LaunchSongInBrowserCommand,
  LaunchSongInBrowserHandler,
  ReorderSongCommand,
  ReorderSongHandler,
  UpdateSongCommand,
  UpdateSongHandler,
} from '../application/commands/AdminSongCommands.ts';
import { EnqueueSongCommand, EnqueueSongHandler } from '../application/commands/EnqueueSongCommand.ts';
import {
  ResetClientCooldownCommand,
  ResetClientCooldownHandler,
  UpdateSettingsCommand,
  UpdateSettingsHandler,
} from '../application/commands/SettingsCommands.ts';
import { CommandBus, QueryBus } from '../application/cqrs/Bus.ts';
import {
  GetClientCooldownStatusHandler,
  GetClientCooldownStatusQuery,
  GetQueueHandler,
  GetQueueQuery,
  GetSettingsHandler,
  GetSettingsQuery,
  VerifyAdminPinHandler,
  VerifyAdminPinQuery,
} from '../application/queries/KaraokeQueries.ts';
import { ClientCooldown } from '../domain/entities/ClientCooldown.ts';
import { KaraokeSettings } from '../domain/entities/KaraokeSettings.ts';
import { SongRequest } from '../domain/entities/SongRequest.ts';
import { CooldownActiveError, InvalidSettingsError } from '../domain/errors/DomainError.ts';
import { ICooldownRepository } from '../domain/repositories/ICooldownRepository.ts';
import { IKaraokeSettingsRepository } from '../domain/repositories/IKaraokeSettingsRepository.ts';
import { ISongQueueRepository } from '../domain/repositories/ISongQueueRepository.ts';
import { BrowserLaunchResult, IBrowserLauncher } from '../domain/services/IBrowserLauncher.ts';
import { BrowserType, buildYouTubeSearchUrl } from '../domain/value-objects/BrowserType.ts';

class InMemorySongRepo implements ISongQueueRepository {
  private readonly items = new Map<string, SongRequest>();

  async getAll(): Promise<SongRequest[]> {
    return Array.from(this.items.values()).map((s) => SongRequest.rehydrate(s.toPrimitives()));
  }

  async getById(id: string): Promise<SongRequest | null> {
    const found = this.items.get(id);
    return found ? SongRequest.rehydrate(found.toPrimitives()) : null;
  }

  async save(song: SongRequest): Promise<void> {
    this.items.set(song.id, SongRequest.rehydrate(song.toPrimitives()));
  }

  async saveMany(songs: SongRequest[]): Promise<void> {
    for (const s of songs) {
      await this.save(s);
    }
  }

  async delete(id: string): Promise<void> {
    this.items.delete(id);
  }

  async clear(scope: 'played' | 'all'): Promise<void> {
    if (scope === 'all') {
      this.items.clear();
      return;
    }
    for (const [id, song] of this.items.entries()) {
      if (song.status === 'played') {
        this.items.delete(id);
      }
    }
  }
}

class InMemorySettingsRepo implements IKaraokeSettingsRepository {
  private settings = KaraokeSettings.createDefault();

  async get(): Promise<KaraokeSettings> {
    return KaraokeSettings.rehydrate(this.settings.toPrimitives());
  }

  async save(settings: KaraokeSettings): Promise<void> {
    this.settings = KaraokeSettings.rehydrate(settings.toPrimitives());
  }
}

class InMemoryCooldownRepo implements ICooldownRepository {
  private cooldown = ClientCooldown.empty();

  async get(): Promise<ClientCooldown> {
    return ClientCooldown.rehydrate(this.cooldown.getLastEnqueuedAt());
  }

  async save(cooldown: ClientCooldown): Promise<void> {
    this.cooldown = ClientCooldown.rehydrate(cooldown.getLastEnqueuedAt());
  }
}

class SpyBrowserLauncher implements IBrowserLauncher {
  public calls: { url: string; browser: BrowserType }[] = [];

  async openYouTubeSearch(url: string, browser: BrowserType): Promise<BrowserLaunchResult> {
    this.calls.push({ url, browser });
    return {
      launched: true,
      browserUsed: browser,
      url,
      fallbackUsed: false,
      message: `Opened in ${browser}`,
    };
  }
}

function createTestBuses() {
  const songRepo = new InMemorySongRepo();
  const settingsRepo = new InMemorySettingsRepo();
  const cooldownRepo = new InMemoryCooldownRepo();
  const browserLauncher = new SpyBrowserLauncher();

  const commandBus = new CommandBus();
  commandBus.register(
    'EnqueueSongCommand',
    new EnqueueSongHandler(songRepo, settingsRepo, cooldownRepo, browserLauncher)
  );
  commandBus.register('CreateAdminSongCommand', new CreateAdminSongHandler(songRepo));
  commandBus.register('UpdateSongCommand', new UpdateSongHandler(songRepo));
  commandBus.register('DeleteSongCommand', new DeleteSongHandler(songRepo));
  commandBus.register('ReorderSongCommand', new ReorderSongHandler(songRepo));
  commandBus.register(
    'LaunchSongInBrowserCommand',
    new LaunchSongInBrowserHandler(songRepo, settingsRepo, browserLauncher)
  );
  commandBus.register('UpdateSettingsCommand', new UpdateSettingsHandler(settingsRepo));
  commandBus.register('ResetClientCooldownCommand', new ResetClientCooldownHandler(cooldownRepo));

  const queryBus = new QueryBus();
  queryBus.register('GetQueueQuery', new GetQueueHandler(songRepo));
  queryBus.register(
    'GetClientCooldownStatusQuery',
    new GetClientCooldownStatusHandler(settingsRepo, cooldownRepo)
  );
  queryBus.register('GetSettingsQuery', new GetSettingsHandler(settingsRepo));
  queryBus.register('VerifyAdminPinQuery', new VerifyAdminPinHandler(settingsRepo));

  return { commandBus, queryBus, browserLauncher };
}

test('buildYouTubeSearchUrl appends karaoke and encodes query', () => {
  const url = buildYouTubeSearchUrl('Bohemian Rhapsody');
  assert.equal(
    url,
    'https://www.youtube.com/results?search_query=Bohemian%20Rhapsody%20karaoke'
  );
});

test('Client enqueue enforces cooldown and launches selected browser', async () => {
  const { commandBus, queryBus, browserLauncher } = createTestBuses();

  const first = await commandBus.dispatch(
    new EnqueueSongCommand({
      title: 'Música Ligera',
      artist: 'Soda Stereo',
      requestedBy: 'Mesa 1',
      launchInBrowser: true,
      browserOverride: 'brave',
    })
  );

  assert.equal(first.song.title, 'Música Ligera');
  assert.equal(browserLauncher.calls.length, 1);
  assert.equal(browserLauncher.calls[0].browser, 'brave');

  const cooldownStatus = await queryBus.ask(new GetClientCooldownStatusQuery());
  assert.equal(cooldownStatus.canEnqueue, false);
  assert.ok(cooldownStatus.remainingSeconds > 0);

  await assert.rejects(
    () => commandBus.dispatch(new EnqueueSongCommand({ title: 'Otra Canción' })),
    CooldownActiveError
  );

  await commandBus.dispatch(new ResetClientCooldownCommand());
  const afterReset = await queryBus.ask(new GetClientCooldownStatusQuery());
  assert.equal(afterReset.canEnqueue, true);
});

test('Admin CRUD creates, updates, reorders, launches in Safari, and deletes songs', async () => {
  const { commandBus, queryBus, browserLauncher } = createTestBuses();

  const s1 = await commandBus.dispatch(
    new CreateAdminSongCommand({ title: 'Lamento Boliviano', artist: 'Enanitos Verdes' })
  );
  const s2 = await commandBus.dispatch(
    new CreateAdminSongCommand({ title: 'De Música Ligera', artist: 'Soda Stereo' })
  );

  await commandBus.dispatch(new ReorderSongCommand({ songId: s2.id, direction: 'up' }));
  let queue = await queryBus.ask(new GetQueueQuery());
  assert.deepEqual(
    queue.map((q) => q.id),
    [s2.id, s1.id]
  );

  await commandBus.dispatch(
    new UpdateSongCommand({ id: s2.id, title: 'Persiana Americana', status: 'playing' })
  );
  const launch = await commandBus.dispatch(
    new LaunchSongInBrowserCommand({ songId: s1.id, browserOverride: 'safari', markAsPlaying: true })
  );
  assert.equal(launch.browserUsed, 'safari');
  assert.equal(browserLauncher.calls[0].browser, 'safari');

  await commandBus.dispatch(new DeleteSongCommand(s1.id));
  queue = await queryBus.ask(new GetQueueQuery());
  assert.equal(queue.length, 1);
  assert.equal(queue[0].title, 'Persiana Americana');
});

test('Settings validation and Admin PIN verification', async () => {
  const { commandBus, queryBus } = createTestBuses();

  assert.equal(await queryBus.ask(new VerifyAdminPinQuery('1234')), true);
  assert.equal(await queryBus.ask(new VerifyAdminPinQuery('0000')), false);

  await commandBus.dispatch(
    new UpdateSettingsCommand({
      cooldownSeconds: 120,
      preferredBrowser: 'safari',
      adminPin: '9876',
    })
  );

  const settings = await queryBus.ask(new GetSettingsQuery());
  assert.equal(settings.cooldownSeconds, 120);
  assert.equal(settings.preferredBrowser, 'safari');
  assert.equal(await queryBus.ask(new VerifyAdminPinQuery('9876')), true);

  await assert.rejects(
    () => commandBus.dispatch(new UpdateSettingsCommand({ cooldownSeconds: -5 })),
    InvalidSettingsError
  );
});
