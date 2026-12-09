import { ClientCooldown } from '../entities/ClientCooldown';

export interface ICooldownRepository {
  get(): Promise<ClientCooldown>;
  save(cooldown: ClientCooldown): Promise<void>;
}
