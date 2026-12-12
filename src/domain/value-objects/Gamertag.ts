import InvalidValueError from '../InvalidValueError';
import { TinyTypeOf } from 'tiny-types';

export default class Gamertag extends TinyTypeOf<string>() {
  public constructor(value: string) {
    if (value == null || value.length > 15) {
      throw new InvalidValueError(`Invalid Gamertag: ${value}`);
    }

    super(value);
  }
}
