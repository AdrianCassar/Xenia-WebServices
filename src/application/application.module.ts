import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { MongooseModule } from '@nestjs/mongoose';
import {
  Session,
  SessionSchema,
} from 'src/infrastructure/persistence/models/SessionSchema';
import { PersistenceModule } from 'src/infrastructure/persistence/persistence.module';
import { CreatePlayerCommandHandler } from './commandHandlers/CreatePlayerCommandHandler';
import { CreateSessionCommandHandler } from './commandHandlers/CreateSessionCommandHandler';
import { AddSessionContextCommandHandler } from './commandHandlers/AddSessionContextCommandHandler';
import { HeartbeatSessionCommandHandler } from './commandHandlers/HeartbeatSessionCommandHandler';
import { AddSessionPropertyCommandHandler } from './commandHandlers/AddSessionPropertyCommandHandler';
import {
  DeleteSessionCommandHandler,
  DeleteSessionsCommandHandler,
} from './commandHandlers/DeleteSessionCommandHandler';
import { JoinSessionCommandHandler } from './commandHandlers/JoinSessionCommandHandler';
import { LeaveSessionCommandHandler } from './commandHandlers/LeaveSessionCommandHandler';
import { MigrateSessionCommandHandler } from './commandHandlers/MigrateSessionCommandHandler';
import { ModifySessionCommandHandler } from './commandHandlers/ModifySessionCommandHandler';
import { SetPlayerSessionIdCommandHandler } from './commandHandlers/SetPlayerSessionIdCommandHandler';
import { UpdateLeaderboardCommandHandler } from './commandHandlers/UpdateLeaderboardCommandHandler';
import { ReadLeaderboardsQueryHandler } from './queryHandlers/ReadLeaderboardsQueryHandler';
import { EnumerateLeaderboardsQueryHandler } from './queryHandlers/EnumerateLeaderboardsQueryHandler';
import { EstimateRankQueryHandler } from './queryHandlers/EstimateRankQueryHandler';
import { FindPlayerQueryHandler } from './queryHandlers/FindPlayerQueryHandler';
import { GetPlayerQueryHandler } from './queryHandlers/GetPlayerQueryHandler';
import { GetSessionsQueryHandler } from './queryHandlers/GetSessionQueryHandler';
import { SessionSearchQueryHandler } from './queryHandlers/SessionSearchQueryHandler';
import { AggregateSessionCommandHandler } from './commandHandlers/AggregateSessionCommandHandler';
import { ProcessClientAddressCommandHandler } from './commandHandlers/ProcessClientAddressCommandHandler';
import { GetPlayersQueryHandler } from './queryHandlers/GetPlayersQueryHandler';
import { UpdatePlayerCommandHandler } from './commandHandlers/UpdatePlayerCommandHandler';
import { GetPlayerGamertagQueryHandler } from './queryHandlers/GetPlayerGamertagQueryHandle';
import { XStorageUploadCommandHandler } from './commandHandlers/XStorageUploadCommandHandler';
import { XStorageDownloadCommandHandler } from './commandHandlers/XStorageDownloadCommandHandler';
import { XStorageDeleteCommandHandler } from './commandHandlers/XStorageDeleteCommandHandler';
import { XStorageBuildServerPathCommandHandler } from './commandHandlers/XStorageBuildServerPathCommandHandler';
import { GetTitleSessionsQueryHandler } from './queryHandlers/GetTitleSessionsQueryHandler';
import { DeleteMyProfilesQueryHandler } from './queryHandlers/DeleteAllMyProfilesQueryHandler';
import { WriteStatsCommandHandler } from './commandHandlers/WriteStatsCommandHandler';

export const queryHandlers = [
  GetSessionsQueryHandler,
  SessionSearchQueryHandler,
  FindPlayerQueryHandler,
  GetPlayerQueryHandler,
  GetPlayersQueryHandler,
  UpdatePlayerCommandHandler,
  ReadLeaderboardsQueryHandler,
  EnumerateLeaderboardsQueryHandler,
  EstimateRankQueryHandler,
  GetPlayerGamertagQueryHandler,
  XStorageDeleteCommandHandler,
  XStorageUploadCommandHandler,
  XStorageDownloadCommandHandler,
  XStorageBuildServerPathCommandHandler,
  GetTitleSessionsQueryHandler,
  DeleteMyProfilesQueryHandler,
];

export const commandHandlers = [
  CreateSessionCommandHandler,
  ModifySessionCommandHandler,
  JoinSessionCommandHandler,
  LeaveSessionCommandHandler,
  CreatePlayerCommandHandler,
  DeleteSessionCommandHandler,
  DeleteSessionsCommandHandler,
  SetPlayerSessionIdCommandHandler,
  UpdateLeaderboardCommandHandler,
  MigrateSessionCommandHandler,
  AddSessionContextCommandHandler,
  HeartbeatSessionCommandHandler,
  AddSessionPropertyCommandHandler,
  AggregateSessionCommandHandler,
  ProcessClientAddressCommandHandler,
  WriteStatsCommandHandler,
];

@Module({
  imports: [
    CqrsModule,
    PersistenceModule,
    MongooseModule.forFeature([{ name: Session.name, schema: SessionSchema }]),
  ],
  providers: [...queryHandlers, ...commandHandlers],
})
export class ApplicationModule {}
