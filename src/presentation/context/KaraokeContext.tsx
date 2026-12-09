import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  ClearQueueCommand,
  CreateAdminSongCommand,
  DeleteSongCommand,
  LaunchSongInBrowserCommand,
  ReorderSongCommand,
  UpdateSongCommand,
} from '../../application/commands/AdminSongCommands';
import {
  EnqueueSongCommand,
  EnqueueSongResult,
} from '../../application/commands/EnqueueSongCommand';
import {
  ResetClientCooldownCommand,
  UpdateSettingsCommand,
} from '../../application/commands/SettingsCommands';
import { KaraokeSettingsDto, SongDto } from '../../application/dtos/KaraokeDtos';
import {
  GetClientCooldownStatusQuery,
  GetQueueQuery,
  GetSettingsQuery,
  VerifyAdminPinQuery,
} from '../../application/queries/KaraokeQueries';
import { createAppContainer } from '../../di/container';
import { CooldownStatus } from '../../domain/entities/ClientCooldown';
import { BrowserLaunchResult } from '../../domain/services/IBrowserLauncher';
import { BrowserType } from '../../domain/value-objects/BrowserType';
import { SongStatus } from '../../domain/value-objects/SongStatus';

interface KaraokeContextValue {
  queue: SongDto[];
  settings: KaraokeSettingsDto;
  cooldownStatus: CooldownStatus;
  isLoading: boolean;
  isAdminUnlocked: boolean;
  refreshAll: () => Promise<void>;
  enqueueSong: (input: {
    title: string;
    artist?: string;
    requestedBy?: string;
    launchInBrowser?: boolean;
    browserOverride?: BrowserType;
  }) => Promise<EnqueueSongResult>;
  createAdminSong: (input: {
    title: string;
    artist?: string;
    requestedBy?: string;
  }) => Promise<SongDto>;
  updateSong: (input: {
    id: string;
    title?: string;
    artist?: string;
    requestedBy?: string;
    youtubeQuery?: string;
    status?: SongStatus;
  }) => Promise<SongDto>;
  deleteSong: (songId: string) => Promise<void>;
  reorderSong: (songId: string, direction: 'up' | 'down') => Promise<void>;
  clearQueue: (scope: 'played' | 'all') => Promise<void>;
  launchSongInBrowser: (
    songId: string,
    browserOverride?: BrowserType,
    markAsPlaying?: boolean
  ) => Promise<BrowserLaunchResult>;
  updateSettings: (input: {
    cooldownSeconds?: number;
    preferredBrowser?: BrowserType;
    adminPin?: string;
  }) => Promise<KaraokeSettingsDto>;
  resetClientCooldown: () => Promise<void>;
  unlockAdmin: (pin: string) => Promise<boolean>;
  lockAdmin: () => void;
}

const DEFAULT_SETTINGS: KaraokeSettingsDto = {
  cooldownSeconds: 60,
  preferredBrowser: 'chrome',
  updatedAt: 0,
};

const DEFAULT_COOLDOWN: CooldownStatus = {
  canEnqueue: true,
  remainingSeconds: 0,
  cooldownSeconds: 60,
  nextAvailableAt: null,
};

const KaraokeContext = createContext<KaraokeContextValue | null>(null);

export function KaraokeProvider({ children }: { children: React.ReactNode }) {
  const container = useMemo(() => createAppContainer(), []);
  const [queue, setQueue] = useState<SongDto[]>([]);
  const [settings, setSettings] = useState<KaraokeSettingsDto>(DEFAULT_SETTINGS);
  const [cooldownStatus, setCooldownStatus] = useState<CooldownStatus>(DEFAULT_COOLDOWN);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);

  const refreshAll = useCallback(async () => {
    const [nextQueue, nextSettings, nextCooldown] = await Promise.all([
      container.queryBus.ask(new GetQueueQuery()),
      container.queryBus.ask(new GetSettingsQuery()),
      container.queryBus.ask(new GetClientCooldownStatusQuery()),
    ]);
    setQueue(nextQueue);
    setSettings(nextSettings);
    setCooldownStatus(nextCooldown);
  }, [container]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [nextQueue, nextSettings, nextCooldown] = await Promise.all([
          container.queryBus.ask(new GetQueueQuery()),
          container.queryBus.ask(new GetSettingsQuery()),
          container.queryBus.ask(new GetClientCooldownStatusQuery()),
        ]);
        if (mounted) {
          setQueue(nextQueue);
          setSettings(nextSettings);
          setCooldownStatus(nextCooldown);
        }
      } catch {
        // Ignore initial load errors and allow manual refresh
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [container]);

  // Live 1s countdown ticker while cooldown is active
  useEffect(() => {
    if (cooldownStatus.canEnqueue || cooldownStatus.remainingSeconds <= 0) {
      return;
    }
    const timer = setInterval(() => {
      container.queryBus
        .ask(new GetClientCooldownStatusQuery())
        .then(setCooldownStatus)
        .catch(() => {});
    }, 1000);
    return () => clearInterval(timer);
  }, [container, cooldownStatus.canEnqueue, cooldownStatus.remainingSeconds]);

  const enqueueSong = useCallback(
    async (input: {
      title: string;
      artist?: string;
      requestedBy?: string;
      launchInBrowser?: boolean;
      browserOverride?: BrowserType;
    }) => {
      const result = await container.commandBus.dispatch(new EnqueueSongCommand(input));
      await refreshAll();
      return result;
    },
    [container, refreshAll]
  );

  const createAdminSong = useCallback(
    async (input: { title: string; artist?: string; requestedBy?: string }) => {
      const song = await container.commandBus.dispatch(new CreateAdminSongCommand(input));
      await refreshAll();
      return song;
    },
    [container, refreshAll]
  );

  const updateSong = useCallback(
    async (input: {
      id: string;
      title?: string;
      artist?: string;
      requestedBy?: string;
      youtubeQuery?: string;
      status?: SongStatus;
    }) => {
      const song = await container.commandBus.dispatch(new UpdateSongCommand(input));
      await refreshAll();
      return song;
    },
    [container, refreshAll]
  );

  const deleteSong = useCallback(
    async (songId: string) => {
      await container.commandBus.dispatch(new DeleteSongCommand(songId));
      await refreshAll();
    },
    [container, refreshAll]
  );

  const reorderSong = useCallback(
    async (songId: string, direction: 'up' | 'down') => {
      await container.commandBus.dispatch(new ReorderSongCommand({ songId, direction }));
      await refreshAll();
    },
    [container, refreshAll]
  );

  const clearQueue = useCallback(
    async (scope: 'played' | 'all') => {
      await container.commandBus.dispatch(new ClearQueueCommand(scope));
      await refreshAll();
    },
    [container, refreshAll]
  );

  const launchSongInBrowser = useCallback(
    async (songId: string, browserOverride?: BrowserType, markAsPlaying = true) => {
      const result = await container.commandBus.dispatch(
        new LaunchSongInBrowserCommand({ songId, browserOverride, markAsPlaying })
      );
      await refreshAll();
      return result;
    },
    [container, refreshAll]
  );

  const updateSettings = useCallback(
    async (input: {
      cooldownSeconds?: number;
      preferredBrowser?: BrowserType;
      adminPin?: string;
    }) => {
      const updated = await container.commandBus.dispatch(new UpdateSettingsCommand(input));
      await refreshAll();
      return updated;
    },
    [container, refreshAll]
  );

  const resetClientCooldown = useCallback(async () => {
    await container.commandBus.dispatch(new ResetClientCooldownCommand());
    await refreshAll();
  }, [container, refreshAll]);

  const unlockAdmin = useCallback(
    async (pin: string) => {
      const valid = await container.queryBus.ask(new VerifyAdminPinQuery(pin));
      if (valid) {
        setIsAdminUnlocked(true);
      }
      return valid;
    },
    [container]
  );

  const lockAdmin = useCallback(() => {
    setIsAdminUnlocked(false);
  }, []);

  const value = useMemo<KaraokeContextValue>(
    () => ({
      queue,
      settings,
      cooldownStatus,
      isLoading,
      isAdminUnlocked,
      refreshAll,
      enqueueSong,
      createAdminSong,
      updateSong,
      deleteSong,
      reorderSong,
      clearQueue,
      launchSongInBrowser,
      updateSettings,
      resetClientCooldown,
      unlockAdmin,
      lockAdmin,
    }),
    [
      queue,
      settings,
      cooldownStatus,
      isLoading,
      isAdminUnlocked,
      refreshAll,
      enqueueSong,
      createAdminSong,
      updateSong,
      deleteSong,
      reorderSong,
      clearQueue,
      launchSongInBrowser,
      updateSettings,
      resetClientCooldown,
      unlockAdmin,
      lockAdmin,
    ]
  );

  return <KaraokeContext.Provider value={value}>{children}</KaraokeContext.Provider>;
}

export function useKaraoke(): KaraokeContextValue {
  const ctx = useContext(KaraokeContext);
  if (!ctx) {
    throw new Error('useKaraoke debe usarse dentro de KaraokeProvider.');
  }
  return ctx;
}
