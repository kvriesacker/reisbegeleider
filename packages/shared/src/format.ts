const COLORS = ['#6c5ffc', '#05c3fb', '#09ad95', '#f7b731', '#e82646', '#fc5296', '#1170e4', '#45aaf2'];

export const chartColors = COLORS;

export function initials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('');
}

export function avatarColor(id: number): string {
  return COLORS[id % COLORS.length];
}

/** '2027-04-10T00:00:00.000Z' -> '10/04/2027' */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

export function daysUntil(iso: string, today = new Date()): number {
  const start = new Date(iso.slice(0, 10) + 'T00:00');
  const t = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.ceil((start.getTime() - t.getTime()) / 864e5);
}

const BADGES: Record<string, string> = {
  Bevestigd: 'ok',
  Actief: 'ok',
  Goedgekeurd: 'ok',
  Volzet: 'pri',
  Nieuw: 'pri',
  Optie: 'warn',
  'In behandeling': 'warn',
  'Begeleider gezocht': 'bad',
  'Documenten ontbreken': 'bad',
  Afgewezen: 'bad',
  Inactief: 'bad',
};

export function badgeClass(status: string): string {
  return 'bdg b-' + (BADGES[status] ?? 'warn');
}

export function percent(part: number, total: number): number {
  return total ? Math.round((part / total) * 100) : 0;
}
