import { Model } from 'mongoose';
import { ConsoleLogger, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import IPlayerRepository from 'src/domain/repositories/IPlayerRepository';
import Player from 'src/domain/aggregates/Player';
import PlayerDomainMapper from '../mappers/PlayerDomainMapper';
import PlayerPersistenceMapper from '../mappers/PlayerPersistenceMapper';
import { PlayerDocument } from '../models/PlayerSchema';
import Xuid from 'src/domain/value-objects/Xuid';
import IpAddress from 'src/domain/value-objects/IpAddress';
import MacAddress from 'src/domain/value-objects/MacAddress';
import Gamertag from 'src/domain/value-objects/Gamertag';

@Injectable()
export default class PlayerRepository implements IPlayerRepository {
  constructor(
    private readonly logger: ConsoleLogger,
    @InjectModel(Player.name)
    private PlayerModel: Model<PlayerDocument>,
    private readonly playerDomainMapper: PlayerDomainMapper,
    private readonly playerPersistenceMapper: PlayerPersistenceMapper,
  ) {
    this.logger.setContext(PlayerRepository.name);
  }

  public async save(player: Player): Promise<Player> {
    const player_document = await this.PlayerModel.findOneAndUpdate(
      {
        xuid: player.xuid.value,
      },
      this.playerPersistenceMapper.mapToDataModel(player),
      {
        upsert: true,
        returnDocument: 'after',
      },
    );

    return this.playerDomainMapper.mapToDomainModel(player_document);
  }

  public async findByXuids(xuids: Xuid[]): Promise<Player[]> {
    const player_xuids: string[] = xuids.map((_xuid: Xuid) => {
      return _xuid.value;
    });

    const players_docs = await this.PlayerModel.find({
      xuid: player_xuids,
    });

    const players: Player[] = players_docs.map((document) => {
      return this.playerDomainMapper.mapToDomainModel(document);
    });

    return players;
  }

  public async findByXuid(xuid: Xuid): Promise<Player> {
    if (!xuid) {
      return undefined;
    }

    const player = await this.PlayerModel.findOne({
      xuid: xuid.value,
    });

    if (!player) {
      return undefined;
    }

    return this.playerDomainMapper.mapToDomainModel(player);
  }

  // Workaround: Guess that it's the most recently active player.
  public async findByAddress(ip: IpAddress): Promise<Player> {
    const player = await this.PlayerModel.findOne({
      hostAddress: ip.value,
    }).sort({ updatedAt: -1 });

    if (!player) {
      return undefined;
    }

    return this.playerDomainMapper.mapToDomainModel(player);
  }

  public async findByConsole(ip: IpAddress, mac: MacAddress) {
    const players_docs = await this.PlayerModel.find({
      hostAddress: ip.value,
      macAddress: mac.value,
    });

    return players_docs.map((document) => {
      return this.playerDomainMapper.mapToDomainModel(document);
    });
  }

  public async DeleteAllMyProfilesByAddress(ip: IpAddress): Promise<Player[]> {
    const players_docs = await this.PlayerModel.find({
      hostAddress: ip.value,
    });

    const players: Player[] = players_docs.map((document) => {
      return this.playerDomainMapper.mapToDomainModel(document);
    });

    await this.PlayerModel.deleteMany({
      hostAddress: ip.value,
    });

    return players;
  }

  public async findByGamertag(gamertag: Gamertag): Promise<Player> {
    const player = await this.PlayerModel.findOne({
      gamertag: gamertag.value,
    });

    if (!player) {
      return undefined;
    }

    return this.playerDomainMapper.mapToDomainModel(player);
  }
}
