import {
  Controller,
  Post,
  Body,
  ConsoleLogger,
  BadRequestException,
} from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { ApiTags } from '@nestjs/swagger';
import {
  EnumerateLeaderboardsDto,
  EnumerateLeaderboardsType,
  EstimateRankDto,
  ReadLeaderboardsDto,
} from 'src/infrastructure/persistence/dtos/ReadLeaderboardsDto';
import {
  EstimateRankResponseDto,
  LeaderboardsResponseDto,
} from 'src/infrastructure/persistence/dtos/LeaderboardsResponseDto';
import { ReadLeaderboardsQuery } from 'src/application/queries/ReadLeaderboardsQuery';
import { EnumerateLeaderboardsQuery } from 'src/application/queries/EnumerateLeaderboardsQuery';
import { EstimateRankQuery } from 'src/application/queries/EstimateRankQuery';

@ApiTags('Leaderboard')
@Controller('/leaderboards')
export class LeaderboardsController {
  constructor(
    private readonly logger: ConsoleLogger,
    private readonly queryBus: QueryBus,
  ) {
    this.logger.setContext(LeaderboardsController.name);
  }

  // XUserReadStats
  @Post('/find')
  async readStats(
    @Body() request: ReadLeaderboardsDto,
  ): Promise<LeaderboardsResponseDto> {
    if (
      typeof request?.title_id !== 'string' ||
      !Array.isArray(request.players) ||
      !Array.isArray(request.leaderboards)
    ) {
      throw new BadRequestException('Malformed read stats request.');
    }

    return await this.queryBus.execute(new ReadLeaderboardsQuery(request));
  }

  // XUserCreateStatsEnumeratorByXuid/ByRank/ByRating
  @Post('/enumerate')
  async enumerateStats(
    @Body() request: EnumerateLeaderboardsDto,
  ): Promise<LeaderboardsResponseDto> {
    if (
      typeof request?.title_id !== 'string' ||
      !Array.isArray(request.leaderboards) ||
      (request.type === EnumerateLeaderboardsType.Xuid &&
        typeof request.xuid !== 'string')
    ) {
      throw new BadRequestException('Malformed enumerate stats request.');
    }

    return await this.queryBus.execute(new EnumerateLeaderboardsQuery(request));
  }

  // XUserEstimateRankForRating
  @Post('/estimate-rank')
  async estimateRank(
    @Body() request: EstimateRankDto,
  ): Promise<EstimateRankResponseDto> {
    if (
      typeof request?.title_id !== 'string' ||
      !Array.isArray(request.requests)
    ) {
      throw new BadRequestException('Malformed estimate rank request.');
    }

    return await this.queryBus.execute(new EstimateRankQuery(request));
  }
}
