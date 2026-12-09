export class DomainError extends Error {
  public readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
  }
}

export class CooldownActiveError extends DomainError {
  public readonly remainingSeconds: number;

  constructor(remainingSeconds: number) {
    super(
      'COOLDOWN_ACTIVE',
      `Debes esperar ${remainingSeconds}s antes de enlistar otra canción.`
    );
    this.name = 'CooldownActiveError';
    this.remainingSeconds = remainingSeconds;
  }
}

export class SongNotFoundError extends DomainError {
  constructor(songId: string) {
    super('SONG_NOT_FOUND', `No se encontró la canción con id "${songId}".`);
    this.name = 'SongNotFoundError';
  }
}

export class InvalidSongError extends DomainError {
  constructor(message: string) {
    super('INVALID_SONG', message);
    this.name = 'InvalidSongError';
  }
}

export class InvalidSettingsError extends DomainError {
  constructor(message: string) {
    super('INVALID_SETTINGS', message);
    this.name = 'InvalidSettingsError';
  }
}
