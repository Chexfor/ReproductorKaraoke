import {
  ClearQueueHandler,
  CreateAdminSongHandler,
  DeleteSongHandler,
  LaunchSongInBrowserHandler,
  ReorderSongHandler,
  UpdateSongHandler,
} from '../application/commands/AdminSongCommands';
import { EnqueueSongHandler } from '../application/commands/EnqueueSongCommand';
import {
  ResetClientCooldownHandler,
  UpdateSettingsHandler,
} from '../application/commands/SettingsCommands';
import { CommandBus, QueryBus } from '../application/cqrs/Bus';
import {
  GetClientCooldownStatusHandler,
  GetQueueHandler,
  GetSettingsHandler,
  VerifyAdminPinHandler,
} from '../application/queries/KaraokeQueries';
import { ExpoBrowserLauncher } from '../infrastructure/browser/ExpoBrowserLauncher';
import { AsyncStorageCooldownRepository } from '../infrastructure/persistence/AsyncStorageCooldownRepository';
import { AsyncStorageSettingsRepository } from '../infrastructure/persistence/AsyncStorageSettingsRepository';
import { AsyncStorageSongQueueRepository } from '../infrastructure/persistence/AsyncStorageSongQueueRepository';

export interface AppContainer {
  readonly commandBus: CommandBus;
  readonly queryBus: QueryBus;
}

export function createAppContainer(): AppContainer {
  const songRepo = new AsyncStorageSongQueueRepository();
  const settingsRepo = new AsyncStorageSettingsRepository();
  const cooldownRepo = new AsyncStorageCooldownRepository();
  const browserLauncher = new ExpoBrowserLauncher();

  const commandBus = new CommandBus();
  commandBus.register(
    'EnqueueSongCommand',
    new EnqueueSongHandler(songRepo, settingsRepo, cooldownRepo, browserLauncher)
  );
  commandBus.register('CreateAdminSongCommand', new CreateAdminSongHandler(songRepo));
  commandBus.register('UpdateSongCommand', new UpdateSongHandler(songRepo));
  commandBus.register('DeleteSongCommand', new DeleteSongHandler(songRepo));
  commandBus.register('ReorderSongCommand', new ReorderSongHandler(songRepo));
  commandBus.register('ClearQueueCommand', new ClearQueueHandler(songRepo));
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

  return { commandBus, queryBus };
}
