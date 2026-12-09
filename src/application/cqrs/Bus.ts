export interface ICommand<TResult = void> {
  readonly type: string;
  readonly _result?: TResult;
}

export abstract class BaseCommand<TResult = void> implements ICommand<TResult> {
  declare readonly _result?: TResult;
  abstract readonly type: string;
}

export interface ICommandHandler<TCommand extends ICommand<TResult>, TResult = void> {
  execute(command: TCommand): Promise<TResult>;
}

export interface IQuery<TResult> {
  readonly type: string;
  readonly _result?: TResult;
}

export abstract class BaseQuery<TResult> implements IQuery<TResult> {
  declare readonly _result?: TResult;
  abstract readonly type: string;
}

export interface IQueryHandler<TQuery extends IQuery<TResult>, TResult> {
  execute(query: TQuery): Promise<TResult>;
}

/**
 * Dispatches state-mutating commands to their single registered handler.
 */
export class CommandBus {
  private readonly handlers = new Map<string, ICommandHandler<ICommand<unknown>, unknown>>();

  public register<TCommand extends ICommand<TResult>, TResult>(
    type: string,
    handler: ICommandHandler<TCommand, TResult>
  ): void {
    this.handlers.set(type, handler as ICommandHandler<ICommand<unknown>, unknown>);
  }

  public async dispatch<TResult>(command: ICommand<TResult>): Promise<TResult> {
    const handler = this.handlers.get(command.type);
    if (!handler) {
      throw new Error(`No command handler registered for "${command.type}".`);
    }
    return (await handler.execute(command)) as TResult;
  }
}

/**
 * Dispatches read-only queries to their single registered handler.
 */
export class QueryBus {
  private readonly handlers = new Map<string, IQueryHandler<IQuery<unknown>, unknown>>();

  public register<TQuery extends IQuery<TResult>, TResult>(
    type: string,
    handler: IQueryHandler<TQuery, TResult>
  ): void {
    this.handlers.set(type, handler as IQueryHandler<IQuery<unknown>, unknown>);
  }

  public async ask<TResult>(query: IQuery<TResult>): Promise<TResult> {
    const handler = this.handlers.get(query.type);
    if (!handler) {
      throw new Error(`No query handler registered for "${query.type}".`);
    }
    return (await handler.execute(query)) as TResult;
  }
}
