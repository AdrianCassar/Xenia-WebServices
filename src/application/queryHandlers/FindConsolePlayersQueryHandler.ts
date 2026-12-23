import { Inject } from '@nestjs/common';
import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import IPlayerRepository, {
  IPlayerRepositorySymbol,
} from 'src/domain/repositories/IPlayerRepository';
import { FindConsolePlayersQuery } from '../queries/FindConsolePlayersQuery';

@QueryHandler(FindConsolePlayersQuery)
export class FindConsolePlayersQueryHandler implements IQueryHandler<FindConsolePlayersQuery> {
  constructor(
    @Inject(IPlayerRepositorySymbol)
    private repository: IPlayerRepository,
  ) {}

  async execute(query: FindConsolePlayersQuery) {
    return this.repository.findByConsole(query.hostAddress, query.macAddress);
  }
}
