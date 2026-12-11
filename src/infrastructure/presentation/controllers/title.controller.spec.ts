import { ConsoleLogger } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { Test } from '@nestjs/testing';
import { TitleController } from './title.controller';

describe('TitleController', () => {
  let controller: TitleController;
  const logger = { setContext: vi.fn() };

  beforeEach(async () => {
    // Providers are resolved by constructor type, so this only works when
    // decorator metadata is emitted for the controller.
    const moduleRef = await Test.createTestingModule({
      controllers: [TitleController],
      providers: [
        { provide: ConsoleLogger, useValue: logger },
        { provide: QueryBus, useValue: {} },
        { provide: CommandBus, useValue: {} },
      ],
    }).compile();

    controller = moduleRef.get(TitleController);
  });

  it('injects its dependencies by type', () => {
    expect(controller).toBeInstanceOf(TitleController);
    expect(logger.setContext).toHaveBeenCalledWith('TitleController');
  });

  it('returns the fallback for an invalid title ID', async () => {
    await expect(controller.getTitleServers('../etc')).resolves.toEqual([]);
    await expect(controller.getTitlePorts('nope')).resolves.toEqual({});
  });
});
