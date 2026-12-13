import SessionId from 'src/domain/value-objects/SessionId';
import TitleId from 'src/domain/value-objects/TitleId';

export class HeartbeatSessionCommand {
  constructor(
    public readonly titleId: TitleId,
    public readonly sessionId: SessionId,
  ) {}
}
