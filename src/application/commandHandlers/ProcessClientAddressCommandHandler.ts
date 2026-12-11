import { ICommandHandler, CommandHandler } from '@nestjs/cqrs';
import { ProcessClientAddressCommand } from '../commands/ProcessClientAddressCommand';
import ipaddr from 'ipaddr.js';
import { ConsoleLogger } from '@nestjs/common';

@CommandHandler(ProcessClientAddressCommand)
export class ProcessClientAddressCommandHandler implements ICommandHandler<ProcessClientAddressCommand> {
  constructor(private readonly logger: ConsoleLogger) {
    logger.setContext(ProcessClientAddressCommand.name);
  }

  execute(command: ProcessClientAddressCommand): Promise<string> {
    // Must trim ::ffff: from private IPs because session hostAddress is not in IPv6 format.
    const IP = ipaddr.process(command.ip);
    const IP_address = IP.toString();

    this.logger.debug(`Client IP Range: ${IP.range()}`);

    return Promise.resolve(IP_address);
  }
}
