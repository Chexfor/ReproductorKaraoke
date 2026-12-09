import { ICooldownRepository } from '../../domain/repositories/ICooldownRepository';
import { IKaraokeSettingsRepository } from '../../domain/repositories/IKaraokeSettingsRepository';
import { BrowserType } from '../../domain/value-objects/BrowserType';
import { BaseCommand, ICommandHandler } from '../cqrs/Bus';
import { KaraokeSettingsDto } from '../dtos/KaraokeDtos';

export class UpdateSettingsCommand extends BaseCommand<KaraokeSettingsDto> {
  public readonly type = 'UpdateSettingsCommand';

  constructor(
    public readonly payload: {
      cooldownSeconds?: number;
      preferredBrowser?: BrowserType;
      adminPin?: string;
    }
  ) {
    super();
  }
}

export class UpdateSettingsHandler
  implements ICommandHandler<UpdateSettingsCommand, KaraokeSettingsDto>
{
  constructor(private readonly settingsRepo: IKaraokeSettingsRepository) {}

  public async execute(command: UpdateSettingsCommand): Promise<KaraokeSettingsDto> {
    const settings = await this.settingsRepo.get();
    settings.update(command.payload);
    await this.settingsRepo.save(settings);

    return {
      cooldownSeconds: settings.cooldownSeconds,
      preferredBrowser: settings.preferredBrowser,
      updatedAt: settings.updatedAt,
    };
  }
}

export class ResetClientCooldownCommand extends BaseCommand<void> {
  public readonly type = 'ResetClientCooldownCommand';
}

export class ResetClientCooldownHandler
  implements ICommandHandler<ResetClientCooldownCommand, void>
{
  constructor(private readonly cooldownRepo: ICooldownRepository) {}

  public async execute(): Promise<void> {
    const cooldown = await this.cooldownRepo.get();
    cooldown.reset();
    await this.cooldownRepo.save(cooldown);
  }
}
