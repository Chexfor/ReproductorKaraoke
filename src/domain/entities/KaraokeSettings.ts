import { InvalidSettingsError } from '../errors/DomainError';
import { BrowserType, isValidBrowserType } from '../value-objects/BrowserType';

export interface KaraokeSettingsProps {
  readonly cooldownSeconds: number;
  readonly preferredBrowser: BrowserType;
  readonly adminPin: string;
  readonly updatedAt: number;
}

export interface UpdateKaraokeSettingsInput {
  cooldownSeconds?: number;
  preferredBrowser?: BrowserType;
  adminPin?: string;
  now?: number;
}

export const DEFAULT_COOLDOWN_SECONDS = 60;
export const MAX_COOLDOWN_SECONDS = 3600;
export const DEFAULT_ADMIN_PIN = '1234';

/**
 * KaraokeSettings entity holding client cooldown, browser preference, and admin PIN.
 */
export class KaraokeSettings {
  private props: KaraokeSettingsProps;

  private constructor(props: KaraokeSettingsProps) {
    this.props = props;
  }

  public static createDefault(now = Date.now()): KaraokeSettings {
    return new KaraokeSettings({
      cooldownSeconds: DEFAULT_COOLDOWN_SECONDS,
      preferredBrowser: 'chrome',
      adminPin: DEFAULT_ADMIN_PIN,
      updatedAt: now,
    });
  }

  public static rehydrate(props: KaraokeSettingsProps): KaraokeSettings {
    return new KaraokeSettings(props);
  }

  public get cooldownSeconds(): number {
    return this.props.cooldownSeconds;
  }

  public get preferredBrowser(): BrowserType {
    return this.props.preferredBrowser;
  }

  public get adminPin(): string {
    return this.props.adminPin;
  }

  public get updatedAt(): number {
    return this.props.updatedAt;
  }

  public verifyPin(candidate: string): boolean {
    return candidate.trim() === this.props.adminPin;
  }

  public update(input: UpdateKaraokeSettingsInput): void {
    let nextCooldown = this.props.cooldownSeconds;
    if (input.cooldownSeconds !== undefined) {
      if (
        !Number.isFinite(input.cooldownSeconds) ||
        input.cooldownSeconds < 0 ||
        input.cooldownSeconds > MAX_COOLDOWN_SECONDS
      ) {
        throw new InvalidSettingsError(
          `El tiempo de espera debe estar entre 0 y ${MAX_COOLDOWN_SECONDS} segundos.`
        );
      }
      nextCooldown = Math.round(input.cooldownSeconds);
    }

    let nextBrowser = this.props.preferredBrowser;
    if (input.preferredBrowser !== undefined) {
      if (!isValidBrowserType(input.preferredBrowser)) {
        throw new InvalidSettingsError('El navegador seleccionado no es válido.');
      }
      nextBrowser = input.preferredBrowser;
    }

    let nextPin = this.props.adminPin;
    if (input.adminPin !== undefined) {
      const trimmedPin = input.adminPin.trim();
      if (trimmedPin.length < 4 || trimmedPin.length > 12) {
        throw new InvalidSettingsError('El PIN de administrador debe tener entre 4 y 12 caracteres.');
      }
      nextPin = trimmedPin;
    }

    this.props = {
      cooldownSeconds: nextCooldown,
      preferredBrowser: nextBrowser,
      adminPin: nextPin,
      updatedAt: input.now ?? Date.now(),
    };
  }

  public toPrimitives(): KaraokeSettingsProps {
    return { ...this.props };
  }
}
