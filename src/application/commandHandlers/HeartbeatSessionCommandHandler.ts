import { Inject } from '@nestjs/common';
import { ICommandHandler, CommandHandler } from '@nestjs/cqrs';
import ISessionRepository, {
  ISessionRepositorySymbol,
} from 'src/domain/repositories/ISessionRepository';
import { HeartbeatSessionCommand } from '../commands/HeartbeatSessionCommand';

// TODO(Adrian): Deprecate once we can detect user logoff better.
@CommandHandler(HeartbeatSessionCommand)
export class HeartbeatSessionCommandHandler implements ICommandHandler<HeartbeatSessionCommand> {
  constructor(
    @Inject(ISessionRepositorySymbol)
    private repository: ISessionRepository,
  ) {}

  async execute(command: HeartbeatSessionCommand) {
    const session = await this.repository.findSession(
      command.titleId,
      command.sessionId,
    );

    if (!session || session.deleted) {
      return undefined;
    }

    // Saving refreshes updatedAt, which resets the session's TTL.
    await this.repository.save(session);

    return session;
  }
}
