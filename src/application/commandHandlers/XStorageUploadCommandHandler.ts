import { ICommandHandler, CommandHandler } from '@nestjs/cqrs';
import { XStorageUploadCommand } from '../commands/XStorageUploadCommand';
import { existsSync } from 'fs';
import path from 'path';
import { mkdir, readFile, writeFile } from 'fs/promises';
import { ConsoleLogger, PayloadTooLargeException } from '@nestjs/common';

export enum UploadState {
  Error = -1,
  Uploaded = 0,
  Not_Modified = 1,
}

@CommandHandler(XStorageUploadCommand)
export class XStorageUploadCommandHandler implements ICommandHandler<XStorageUploadCommand> {
  constructor(private readonly logger: ConsoleLogger) {}

  async execute(command: XStorageUploadCommand): Promise<number> {
    const dir_path = path.parse(command.path);

    const buffer_size = command.buffer.byteLength;

    if (buffer_size > command.buffer_size_limit) {
      throw new PayloadTooLargeException(
        `${dir_path.name} of size ${buffer_size}b exceeds maximum size of ${command.buffer_size_limit}b.`,
      );
    }

    if (buffer_size == 0) {
      return UploadState.Error;
    }

    try {
      if (!existsSync(dir_path.dir)) {
        await mkdir(dir_path.dir, { recursive: true });
      }

      if (
        existsSync(command.path) &&
        (await readFile(command.path)).compare(command.buffer) == 0
      ) {
        return UploadState.Not_Modified;
      }

      await writeFile(command.path, command.buffer);

      return UploadState.Uploaded;
    } catch {
      return UploadState.Error;
    }
  }
}
