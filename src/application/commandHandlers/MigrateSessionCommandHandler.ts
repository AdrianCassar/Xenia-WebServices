import { ConsoleLogger, Inject } from '@nestjs/common';
import { ICommandHandler, CommandHandler } from '@nestjs/cqrs';
import Session from 'src/domain/aggregates/Session';
import ISessionRepository, {
  ISessionRepositorySymbol,
} from 'src/domain/repositories/ISessionRepository';
import IPlayerRepository, {
  IPlayerRepositorySymbol,
} from 'src/domain/repositories/IPlayerRepository';
import Xuid from 'src/domain/value-objects/Xuid';
import { MigrateSessionCommand } from '../commands/MigrateSessionCommand';

@CommandHandler(MigrateSessionCommand)
export class MigrateSessionCommandHandler implements ICommandHandler<MigrateSessionCommand> {
  constructor(
    @Inject(ISessionRepositorySymbol)
    private repository: ISessionRepository,
    @Inject(IPlayerRepositorySymbol)
    private player_repository: IPlayerRepository,
    private readonly logger: ConsoleLogger,
  ) {
    logger.setContext(MigrateSessionCommand.name);
  }

  async execute(command: MigrateSessionCommand) {
    this.logger.verbose('\n' + JSON.stringify(command, null, 2));

    let session = await this.repository.findSession(
      command.titleId,
      command.sessionId,
    );

    if (!session) {
      return undefined;
    }

    const previous_ids: Array<string> = [session.id.value];

    while (session.migration) {
      session = await this.repository.findSession(
        command.titleId,
        session.migration,
      );

      if (!session) {
        return undefined;
      }

      previous_ids.push(session.id.value);
    }

    const is_migrated = previous_ids.length > 1;

    if (is_migrated && session.xuid?.equals(command.xuid)) {
      return session;
    }

    const newSession = Session.createMigration({
      session,
      xuid: command.xuid,
      hostAddress: command.hostAddress,
      macAddress: command.macAddress,
      port: command.port,
    });

    session.delete();

    await this.repository.save(newSession);
    await this.repository.save(session);

    await this.updatePlayers(newSession, previous_ids);

    return newSession;
  }

  async updatePlayers(session: Session, previous_ids: Array<string>) {
    for (const xuid of session.players.keys()) {
      const player = await this.player_repository.findByXuid(new Xuid(xuid));

      if (player && previous_ids.includes(player.sessionId?.value)) {
        player.setSession(session.id);

        await this.player_repository.save(player);
      }
    }
  }
}
