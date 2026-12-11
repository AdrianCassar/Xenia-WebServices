import Uuid from './Uuid';

describe('Uuid', () => {
  it('accepts a valid UUID', () => {
    expect(Uuid.isValidValue('123e4567-e89b-42d3-a456-426614174000')).toBe(
      true,
    );
  });

  it('rejects an invalid UUID', () => {
    expect(Uuid.isValidValue('not-a-uuid')).toBe(false);
  });
});
