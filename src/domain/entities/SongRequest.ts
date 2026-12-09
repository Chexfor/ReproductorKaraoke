import { InvalidSongError } from '../errors/DomainError';
import { buildYouTubeSearchUrl } from '../value-objects/BrowserType';
import { SongStatus, isValidSongStatus } from '../value-objects/SongStatus';

export interface SongRequestProps {
  readonly id: string;
  readonly title: string;
  readonly artist: string;
  readonly requestedBy: string;
  readonly youtubeQuery: string;
  readonly youtubeUrl: string;
  readonly status: SongStatus;
  readonly order: number;
  readonly createdAt: number;
  readonly updatedAt: number;
}

export interface CreateSongRequestInput {
  id: string;
  title: string;
  artist?: string;
  requestedBy?: string;
  order: number;
  now?: number;
}

export interface UpdateSongRequestInput {
  title?: string;
  artist?: string;
  requestedBy?: string;
  youtubeQuery?: string;
  status?: SongStatus;
  order?: number;
  now?: number;
}

/**
 * SongRequest aggregate root representing a karaoke track in the queue.
 */
export class SongRequest {
  private props: SongRequestProps;

  private constructor(props: SongRequestProps) {
    this.props = props;
  }

  public static create(input: CreateSongRequestInput): SongRequest {
    const title = input.title.trim();
    if (!title) {
      throw new InvalidSongError('El título de la canción es obligatorio.');
    }

    const artist = (input.artist ?? '').trim();
    const requestedBy = (input.requestedBy ?? '').trim() || 'Cliente';
    const youtubeQuery = artist ? `${title} ${artist}` : title;
    const now = input.now ?? Date.now();

    return new SongRequest({
      id: input.id,
      title,
      artist,
      requestedBy,
      youtubeQuery,
      youtubeUrl: buildYouTubeSearchUrl(youtubeQuery),
      status: 'queued',
      order: Math.max(0, Math.floor(input.order)),
      createdAt: now,
      updatedAt: now,
    });
  }

  public static rehydrate(props: SongRequestProps): SongRequest {
    return new SongRequest(props);
  }

  public get id(): string {
    return this.props.id;
  }

  public get title(): string {
    return this.props.title;
  }

  public get artist(): string {
    return this.props.artist;
  }

  public get requestedBy(): string {
    return this.props.requestedBy;
  }

  public get youtubeQuery(): string {
    return this.props.youtubeQuery;
  }

  public get youtubeUrl(): string {
    return this.props.youtubeUrl;
  }

  public get status(): SongStatus {
    return this.props.status;
  }

  public get order(): number {
    return this.props.order;
  }

  public get createdAt(): number {
    return this.props.createdAt;
  }

  public get updatedAt(): number {
    return this.props.updatedAt;
  }

  public update(input: UpdateSongRequestInput): void {
    const nextTitle = input.title !== undefined ? input.title.trim() : this.props.title;
    if (!nextTitle) {
      throw new InvalidSongError('El título de la canción no puede estar vacío.');
    }

    const nextArtist = input.artist !== undefined ? input.artist.trim() : this.props.artist;
    const nextRequestedBy =
      input.requestedBy !== undefined
        ? input.requestedBy.trim() || 'Cliente'
        : this.props.requestedBy;

    const nextQuery =
      input.youtubeQuery !== undefined
        ? input.youtubeQuery.trim() || (nextArtist ? `${nextTitle} ${nextArtist}` : nextTitle)
        : input.title !== undefined || input.artist !== undefined
          ? nextArtist
            ? `${nextTitle} ${nextArtist}`
            : nextTitle
          : this.props.youtubeQuery;

    if (input.status !== undefined && !isValidSongStatus(input.status)) {
      throw new InvalidSongError(`Estado inválido: "${input.status}".`);
    }

    const nextStatus = input.status ?? this.props.status;
    const nextOrder =
      input.order !== undefined ? Math.max(0, Math.floor(input.order)) : this.props.order;

    this.props = {
      ...this.props,
      title: nextTitle,
      artist: nextArtist,
      requestedBy: nextRequestedBy,
      youtubeQuery: nextQuery,
      youtubeUrl: buildYouTubeSearchUrl(nextQuery),
      status: nextStatus,
      order: nextOrder,
      updatedAt: input.now ?? Date.now(),
    };
  }

  public changeStatus(status: SongStatus, now = Date.now()): void {
    this.update({ status, now });
  }

  public setOrder(order: number, now = Date.now()): void {
    this.update({ order, now });
  }

  public toPrimitives(): SongRequestProps {
    return { ...this.props };
  }
}
