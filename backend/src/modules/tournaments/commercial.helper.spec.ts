import { BadRequestException } from '@nestjs/common';
import { assertHostCanAddPlayers, canHostAddPlayers } from './commercial.helper';

describe('commercial.helper', () => {
  it('locks cash host-adds on Public Circuit', () => {
    expect(
      canHostAddPlayers({ commercial_mode: 'PUBLIC_CIRCUIT', room_pass_paid: false }),
    ).toBe(false);
    expect(() =>
      assertHostCanAddPlayers({
        commercial_mode: 'PUBLIC_CIRCUIT',
        room_pass_paid: false,
        title: 'City Open',
      }),
    ).toThrow(BadRequestException);
  });

  it('allows Private Room host-adds only after the Room Pass is paid', () => {
    expect(
      canHostAddPlayers({ commercial_mode: 'PRIVATE_ROOM', room_pass_paid: false }),
    ).toBe(false);
    expect(
      canHostAddPlayers({ commercial_mode: 'PRIVATE_ROOM', room_pass_paid: true }),
    ).toBe(true);
  });
});
