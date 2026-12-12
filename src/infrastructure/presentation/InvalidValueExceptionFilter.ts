import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ExceptionFilter,
  Logger,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import InvalidValueError from 'src/domain/InvalidValueError';

@Catch(InvalidValueError)
export class InvalidValueExceptionFilter
  extends BaseExceptionFilter
  implements ExceptionFilter
{
  private readonly logger = new Logger(InvalidValueExceptionFilter.name);

  catch(exception: InvalidValueError, host: ArgumentsHost) {
    this.logger.warn(exception.stack);

    super.catch(new BadRequestException(exception.message), host);
  }
}
