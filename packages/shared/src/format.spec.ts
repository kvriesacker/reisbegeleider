import { badgeClass, daysUntil, formatDate, initials, percent } from './format';

describe('format helpers', () => {
  it('formats ISO dates as dd/mm/yyyy', () => {
    expect(formatDate('2027-04-10T00:00:00.000Z')).toBe('10/04/2027');
  });

  it('counts days until a date', () => {
    expect(daysUntil('2027-01-01', new Date(2026, 11, 20))).toBe(12);
  });

  it('takes the first two initials', () => {
    expect(initials('Sara El Amrani')).toBe('SE');
  });

  it('maps statuses to badge colours', () => {
    expect(badgeClass('Bevestigd')).toBe('bdg b-ok');
    expect(badgeClass('Begeleider gezocht')).toBe('bdg b-bad');
    expect(badgeClass('iets anders')).toBe('bdg b-warn');
  });

  it('guards against division by zero', () => {
    expect(percent(3, 0)).toBe(0);
    expect(percent(7, 14)).toBe(50);
  });
});
