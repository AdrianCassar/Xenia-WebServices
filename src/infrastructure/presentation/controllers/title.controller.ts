import { ConsoleLogger, Controller, Get, Header, Param } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { ApiParam, ApiTags } from '@nestjs/swagger';
import { join } from 'path';
import { readFile } from 'fs/promises';
import { existsSync } from 'fs';
import { lookup } from 'dns/promises';
import { isIPv4 } from 'net';
import TitleId from 'src/domain/value-objects/TitleId';

@ApiTags('Title')
@Controller('/title/:titleId')
export class TitleController {
  constructor(
    private readonly logger: ConsoleLogger,
    private readonly queryBus: QueryBus,
    private readonly commandBus: CommandBus,
  ) {
    this.logger.setContext(TitleController.name);
  }

  @Get('/servers')
  @ApiParam({ name: 'titleId', example: '4D5307E6' })
  @Header('content-type', 'application/json')
  async getTitleServers(@Param('titleId') titleId: string) {
    const file = await this.readTitleFile(titleId, 'servers.json', []);

    if (typeof file !== 'string') {
      return file;
    }

    const servers: { address?: string }[] = JSON.parse(file);

    const resolved = await Promise.all(
      servers.map(async (server) => {
        const address = await this.resolveAddress(server.address);
        return address ? { ...server, address } : undefined;
      }),
    );

    return JSON.stringify(resolved.filter(Boolean));
  }

  @Get('/services')
  @ApiParam({ name: 'titleId', example: '4D5307E6' })
  @Header('content-type', 'application/json')
  async getTitleService(@Param('titleId') titleId: string) {
    const file = await this.readTitleFile(titleId, 'services.json', []);

    if (typeof file !== 'string') {
      return file;
    }

    const services: Record<string, { address?: string }[]> = JSON.parse(file);

    // Unresolved services are kept so the game still sees every entry.
    for (const entries of Object.values(services)) {
      for (const service of entries) {
        service.address =
          (await this.resolveAddress(service.address)) ?? service.address;
      }
    }

    return JSON.stringify(services);
  }

  // The game expects IPv4 addresses, so resolve any hostnames first.
  private async resolveAddress(address?: string) {
    if (!address || isIPv4(address)) {
      return address;
    }

    try {
      return (await lookup(address, { family: 4 })).address;
    } catch (error) {
      this.logger.warn(`Failed to resolve ${address}: ${error}`);
      return undefined;
    }
  }

  @Get('/ports')
  @ApiParam({ name: 'titleId', example: '4D5307E6' })
  @Header('content-type', 'application/json')
  async getTitlePorts(@Param('titleId') titleId: string) {
    return this.readTitleFile(titleId, 'ports.json', {});
  }

  @Get('/offers')
  @ApiParam({ name: 'titleId', example: '4D5307E6' })
  @Header('content-type', 'application/json')
  async getTitleOffers(@Param('titleId') titleId: string) {
    return this.readTitleFile(titleId, 'offers.json', []);
  }

  @Get('/hosts')
  @ApiParam({ name: 'titleId', example: '4D5307E6' })
  @Header('content-type', 'application/json')
  async getTitleHosts(@Param('titleId') titleId: string) {
    return this.readTitleFile(titleId, 'hosts.json', {});
  }

  private async readTitleFile(
    titleId: string,
    fileName: string,
    fallback: object,
  ) {
    // Keeps the ID from reaching outside src/titles.
    if (!TitleId.isValidValue(titleId)) {
      return fallback;
    }

    const path = join(
      process.cwd(),
      './src/titles',
      new TitleId(titleId).toString(),
      fileName,
    );

    if (!existsSync(path)) {
      return fallback;
    }

    return readFile(path, 'utf8');
  }
}
