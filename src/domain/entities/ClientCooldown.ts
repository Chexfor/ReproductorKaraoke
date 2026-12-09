import { CooldownActiveError } from '../errors/DomainError';

export interface CooldownStatus {
  readonly canEnqueue: boolean;
  readonly remainingSeconds: number;
  readonly cooldownSeconds: number;
  readonly nextAvailableAt: number | null;
}

/**
 * ClientCooldown tracks when the last client song was enqueued and enforces wait time.
 */
export class ClientCooldown {
  private lastEnqueuedAt: number | null;

  private constructor(lastEnqueuedAt: number | null) {
    this.lastEnqueuedAt = lastEnqueuedAt;
  }

  public static empty(): ClientCooldown {
    return new ClientCooldown(null);
  }

  public static rehydrate(lastEnqueuedAt: number | null): ClientCooldown {
    return new ClientCooldown(lastEnqueuedAt);
  }

  public getLastEnqueuedAt(): number | null {
    return this.lastEnqueuedAt;
  }

  public getStatus(cooldownSeconds: number, now = Date.now()): CooldownStatus {
    if (cooldownSeconds <= 0 || this.lastEnqueuedAt === null) {
      return {
        canEnqueue: true,
        remainingSeconds: 0,
        cooldownSeconds,
        nextAvailableAt: null,
      };
    }

    const nextAvailableAt = this.lastEnqueuedAt + cooldownSeconds * 1000;
    const diffMs = nextAvailableAt - now;
    if (diffMs <= 0) {
      return {
        canEnqueue: true,
        remainingSeconds: 0,
        cooldownSeconds,
        nextAvailableAt: null,
      };
    }

    return {
      canEnqueue: false,
      remainingSeconds: Math.ceil(diffMs / 1000),
      cooldownSeconds,
      nextAvailableAt,
    };
  }

  public assertCanEnqueue(cooldownSeconds: number, now = Date.now()): void {
    const status = this.getStatus(cooldownSeconds, now);
    if (!status.canEnqueue) {
      throw new CooldownActiveError(status.remainingSeconds);
    }
  }

  public recordEnqueue(now = Date.now()): void {
    this.lastEnqueuedAt = now;
  }

  public reset(): void {
    this.lastEnqueuedAt = null;
  }
}
