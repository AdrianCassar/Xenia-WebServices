import InvalidValueError from '../InvalidValueError';
import { TinyTypeOf } from 'tiny-types';

export default class Xuid extends TinyTypeOf<string>() {
  public constructor(value: string) {
    if (!/^[0-9A-Fa-f]+$/.test(value) || value.length != 16) {
      throw new InvalidValueError(`Invalid Xuid: ${value}`);
    }

    super(value.toUpperCase());
  }
}
