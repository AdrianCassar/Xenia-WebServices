export default class InvalidValueError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = InvalidValueError.name;
  }
}
