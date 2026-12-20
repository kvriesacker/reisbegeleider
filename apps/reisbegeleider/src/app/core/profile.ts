import { GuideDetail } from '@reisbegeleider/shared';

export interface ProfileCheck {
  label: string;
  done: boolean;
  link: string;
}

/** Profile completeness items shown on the start page. */
export function profileChecks(g: GuideDetail): ProfileCheck[] {
  return [
    { label: 'Persoonlijke gegevens', done: !!(g.name && g.phone && g.address && g.birthDate), link: '/gegevens' },
    { label: 'Noodcontact', done: !!(g.emergencyName && g.emergencyPhone), link: '/gegevens' },
    { label: 'Kledingmaat', done: !!g.shirtSize, link: '/gegevens' },
    { label: 'Reiservaring (min. 3 landen)', done: g.countries.length >= 3, link: '/ervaring' },
    { label: 'Talen en vaardigheden', done: g.languages.length > 0 && g.skills.length > 0, link: '/ervaring' },
  ];
}

export function profilePercent(g: GuideDetail): number {
  const c = profileChecks(g);
  return Math.round((c.filter((x) => x.done).length / c.length) * 100);
}
