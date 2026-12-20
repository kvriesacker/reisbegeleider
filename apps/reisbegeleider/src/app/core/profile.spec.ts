import { GuideDetail } from '@reisbegeleider/shared';
import { profileChecks, profilePercent } from './profile';

const base: GuideDetail = {
  id: 1, name: 'Test', email: 't@voorbeeld.be', phone: null, address: null, birthDate: null,
  shirtSize: null, emergencyName: null, emergencyPhone: null, languages: [], countries: [], skills: [],
  status: 'Actief', rating: null, tripsLed: 0, docsComplete: 0, trips: [], applications: [],
};

describe('profile completeness', () => {
  it('is 0% for an empty profile', () => {
    expect(profilePercent(base)).toBe(0);
  });

  it('is 100% for a complete profile', () => {
    const full = {
      ...base, phone: '0400', address: 'Straat 1', birthDate: '1990-01-01', shirtSize: 'M',
      emergencyName: 'X', emergencyPhone: '0401', languages: ['NL'], skills: ['EHBO'], countries: ['A', 'B', 'C'],
    };
    expect(profilePercent(full)).toBe(100);
    expect(profileChecks(full).every((c) => c.done)).toBe(true);
  });

  it('needs at least 3 countries', () => {
    const c = profileChecks({ ...base, countries: ['A', 'B'] }).find((x) => x.link === '/ervaring');
    expect(c?.done).toBe(false);
  });
});
