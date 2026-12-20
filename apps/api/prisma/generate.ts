// Deterministic generator for a larger, realistic-looking demo dataset (fictional people and trips).
// Used by seed.ts on top of the hand-written demo records. Same output on every run.

export interface GenGuide {
  id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  birthDate: Date;
  shirtSize: string;
  emergencyName: string;
  emergencyPhone: string;
  languages: string[];
  countries: string[];
  skills: string[];
  status: string;
  rating: number | null;
  tripsLed: number;
  docsComplete: number;
}

export interface GenTrip {
  id: number;
  name: string;
  destination: string;
  type: string;
  startDate: Date;
  endDate: Date;
  participants: number;
  capacity: number;
  guidesNeeded: number;
  status: string;
}

export interface GenApplication {
  guideId: number;
  tripId: number;
  status: string;
  message: string | null;
  createdAt: Date;
}

/** mulberry32: small seeded PRNG so the dataset is the same on every seed. */
function rng(seed: number) {
  let a = seed;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number) => min + Math.floor(next() * (max - min + 1));
  const pick = <T>(xs: readonly T[]) => xs[Math.floor(next() * xs.length)];
  const some = <T>(xs: readonly T[], min: number, max: number) => {
    const copy = [...xs];
    const n = Math.min(int(min, max), copy.length);
    const out: T[] = [];
    while (out.length < n) out.push(copy.splice(Math.floor(next() * copy.length), 1)[0]);
    return out;
  };
  /** Picks a key from {key: weight}. */
  const weighted = (w: Record<string, number>) => {
    const total = Object.values(w).reduce((s, x) => s + x, 0);
    let r = next() * total;
    for (const [k, x] of Object.entries(w)) if ((r -= x) < 0) return k;
    return Object.keys(w)[0];
  };
  return { next, int, pick, some, weighted };
}

const FIRST = ['Emma', 'Noah', 'Olivia', 'Arthur', 'Louise', 'Jules', 'Mila', 'Lucas', 'Elena', 'Liam', 'Nora', 'Adam', 'Marie', 'Victor', 'Ella', 'Louis', 'Lena', 'Finn', 'Julie', 'Mats', 'Hanne', 'Wout', 'Fien', 'Jasper', 'Lore', 'Seppe', 'Amber', 'Rune', 'Febe', 'Warre', 'Yasmine', 'Ayoub', 'Lina', 'Mohamed', 'Sofie', 'Pieter', 'Anouk', 'Thibault', 'Eline', 'Robbe', 'Charlotte', 'Stijn', 'Hind', 'Karim', 'Inge', 'Dries', 'Leen', 'Bart', 'Griet', 'Joris', 'Saar', 'Kato', 'Lars', 'Nina', 'Ruben', 'Zoë', 'Tijs', 'Marthe', 'Ilias', 'Jana'];
const LAST = ['Peeters', 'Janssens', 'Maes', 'Jacobs', 'Mertens', 'Willems', 'Claes', 'Goossens', 'Wouters', 'De Smet', 'Dubois', 'Lambert', 'Dupont', 'Hermans', 'Aerts', 'Pauwels', 'Vermeulen', 'Van den Broeck', 'Michiels', 'Desmet', 'De Clercq', 'Verstraete', 'Cools', 'Van Damme', 'Smets', 'Martens', 'Coppens', 'De Backer', 'Segers', 'Vandenberghe', 'El Idrissi', 'Bakker', 'Hendrickx', 'Stevens', 'Verhoeven', 'Leclercq', 'Bogaerts', 'Van Acker', 'Lemmens', 'Thys', 'De Vos', 'Mahieu', 'Nys', 'Vercammen', 'Moens'];
const CITIES = ['2000 Antwerpen', '9000 Gent', '1000 Brussel', '3000 Leuven', '8000 Brugge', '3500 Hasselt', '2800 Mechelen', '2300 Turnhout', '8500 Kortrijk', '9300 Aalst', '3200 Aarschot', '2500 Lier', '9100 Sint-Niklaas', '8400 Oostende', '3600 Genk', '1500 Halle', '9200 Dendermonde', '2200 Herentals', '8800 Roeselare', '3800 Sint-Truiden'];
const STREETS = ['Kerkstraat', 'Stationsstraat', 'Dorpsstraat', 'Molenstraat', 'Nieuwstraat', 'Schoolstraat', 'Kapelstraat', 'Beekstraat', 'Bosstraat', 'Veldstraat', 'Lindelaan', 'Zandstraat'];
const LANGS = ['EN', 'FR', 'DE', 'ES', 'IT', 'PT', 'AR', 'TR', 'PL', 'RU'];
const SKILLS = ['Wandelen', 'EHBO', 'Fietsen', 'Kajak', 'Klimmen', 'Raften', 'Duiken', 'Skiën', 'Woestijntrek', 'Fotografie', 'Kinderanimatie', 'Gidsen in musea', 'Kamperen', 'Zeilen'];
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

/** Destination, trip types it suits, and name templates. */
const DESTINATIONS: { country: string; types: string[]; names: string[] }[] = [
  { country: 'Italië', types: ['Groepsreis', 'Privé'], names: ['Toscaanse heuvels', 'Dolomieten huttentocht', 'Cinque Terre', 'Siciliaanse smaken', 'Rome & Napels'] },
  { country: 'Spanje', types: ['Groepsreis', 'Avontuur'], names: ['Camino-etappes', 'Andalusië', 'Picos de Europa', 'Mallorca wandelweek', 'Pyreneeën trek'] },
  { country: 'Frankrijk', types: ['Groepsreis', 'Avontuur', 'Privé'], names: ['Ardèche kanotocht', 'GR20 Corsica', 'Provence per fiets', 'Mont Blanc rondje', 'Bretoense kust'] },
  { country: 'Portugal', types: ['Groepsreis'], names: ['Rota Vicentina', 'Madeira levadas', 'Douro & Porto', 'Azoren eilandhoppen'] },
  { country: 'Griekenland', types: ['Groepsreis', 'Privé'], names: ['Kretenzische kloven', 'Cycladen per boot', 'Peloponnesos', 'Meteora & Pindos'] },
  { country: 'Kroatië', types: ['Avontuur', 'Groepsreis'], names: ['Dalmatische kust', 'Plitvice & Velebit', 'Zeilen langs de eilanden'] },
  { country: 'Oostenrijk', types: ['Groepsreis', 'Avontuur'], names: ['Tirol huttentocht', 'Alpen op de fiets', 'Salzkammergut', 'Wintersport Zillertal'] },
  { country: 'Zwitserland', types: ['Avontuur', 'Groepsreis'], names: ['Berner Oberland', 'Haute Route', 'Gletsjertocht Wallis'] },
  { country: 'Noorwegen', types: ['Avontuur'], names: ['Fjorden per kajak', 'Lofoten trektocht', 'Noorderlicht Tromsø'] },
  { country: 'IJsland', types: ['Avontuur', 'Groepsreis'], names: ['Laugavegur', 'Ring Road', 'Gletsjers & geisers'] },
  { country: 'Schotland', types: ['Groepsreis', 'Avontuur'], names: ['West Highland Way', 'Isle of Skye', 'Highlands hike'] },
  { country: 'Ierland', types: ['Groepsreis'], names: ['Wild Atlantic Way', 'Kerry & Connemara'] },
  { country: 'Marokko', types: ['Groepsreis', 'Avontuur'], names: ['Atlas & woestijn', 'Toubkal beklimming', 'Koningssteden', 'Sahara kameeltocht'] },
  { country: 'Jordanië', types: ['Groepsreis'], names: ['Petra & Wadi Rum', 'Jordan Trail'] },
  { country: 'Egypte', types: ['Groepsreis'], names: ['Nijlcruise', 'Sinaï trekking'] },
  { country: 'Peru', types: ['Avontuur'], names: ['Inca Trail', 'Andes trekking', 'Amazone & Cusco'] },
  { country: 'Costa Rica', types: ['Avontuur', 'Groepsreis'], names: ['Vulkanen & jungle', 'Kust tot kust'] },
  { country: 'Nepal', types: ['Avontuur'], names: ['Annapurna circuit', 'Everest base camp'] },
  { country: 'Vietnam', types: ['Groepsreis'], names: ['Van noord naar zuid', 'Ha Long & Sapa'] },
  { country: 'Tanzania', types: ['Avontuur'], names: ['Kilimanjaro', 'Safari & Zanzibar'] },
  { country: 'Ardennen', types: ['Privé', 'Groepsreis'], names: ['Saboteurweekend', 'Teambuilding Ourthe', 'Wandelweekend Bouillon', 'Kajak op de Lesse'] },
  { country: 'Nederland', types: ['Privé', 'Groepsreis'], names: ['Waddenwandeling', 'Fietsen langs de Maas'] },
];

const DAY = 864e5;
const fmt = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY);
const overlaps = (a: GenTrip, b: GenTrip) => a.startDate <= b.endDate && b.startDate <= a.endDate;

const MESSAGES = [
  'Ken de regio goed, vorig jaar nog begeleid.',
  'Beschikbaar in die periode.',
  'Graag als tweede begeleider.',
  'Spreek de taal vloeiend.',
  'Heb mijn EHBO-attest net vernieuwd.',
  'Wil graag eens deze bestemming doen.',
  'Ervaring met groepen van deze grootte.',
  'Kan eventueel ook een dag vroeger vertrekken.',
  null,
  null,
];

export function generateDemoData(opts: { guideIds: number[]; tripIds: number[]; today: Date; seed?: number }) {
  const r = rng(opts.seed ?? 2027);
  const usedNames = new Set<string>();

  const guides: GenGuide[] = opts.guideIds.map((id) => {
    let name: string;
    do name = `${r.pick(FIRST)} ${r.pick(LAST)}`;
    while (usedNames.has(name));
    usedNames.add(name);
    const slug = name.toLowerCase().normalize('NFD').replace(/[^a-z ]/g, '').replace(/ +/g, '.');
    const status = r.weighted({ Actief: 70, Nieuw: 12, 'Documenten ontbreken': 10, Inactief: 8 });
    const isNew = status === 'Nieuw';
    const phone = () => `+32 4${r.int(70, 99)} ${r.int(10, 99)} ${r.int(10, 99)} ${r.int(10, 99)}`;
    return {
      id,
      name,
      email: `${slug}.${id}@voorbeeld.be`,
      phone: phone(),
      address: `${r.pick(STREETS)} ${r.int(1, 180)}, ${r.pick(CITIES)}`,
      birthDate: new Date(Date.UTC(r.int(1962, 2002), r.int(0, 11), r.int(1, 28))),
      shirtSize: r.pick(SIZES),
      emergencyName: `${r.pick(FIRST)} ${name.split(' ').slice(1).join(' ')}`,
      emergencyPhone: phone(),
      languages: ['NL', ...r.some(LANGS, 1, 3)],
      countries: r.some(DESTINATIONS.map((d) => d.country), 1, 4),
      skills: r.some(SKILLS, 1, 3),
      status,
      rating: isNew ? null : Math.round((3.6 + r.next() * 1.4) * 10) / 10,
      tripsLed: isNew ? 0 : r.int(1, 30),
      docsComplete: status === 'Documenten ontbreken' ? r.int(0, 3) : isNew ? r.int(0, 4) : 4,
    };
  });

  // Trips from ~3 months ago until ~15 months ahead, by start date.
  const from = addDays(opts.today, -90);
  const trips: GenTrip[] = opts.tripIds
    .map((id) => {
      const dest = r.pick(DESTINATIONS);
      const type = r.pick(dest.types);
      const start = addDays(from, r.int(0, 540));
      const days = type === 'Privé' ? r.int(1, 3) : type === 'Avontuur' ? r.int(6, 16) : r.int(5, 12);
      const capacity = type === 'Privé' ? r.int(8, 30) : r.int(10, 20);
      const participants = Math.min(capacity, r.int(Math.floor(capacity * 0.2), capacity));
      return {
        id,
        name: `${r.pick(dest.names)} ${start.getUTCFullYear()}`,
        destination: dest.country,
        type,
        startDate: new Date(fmt(start)),
        endDate: new Date(fmt(addDays(start, days))),
        participants,
        capacity,
        guidesNeeded: type === 'Privé' || capacity < 14 ? 1 : 2,
        status: 'Optie',
      };
    })
    .sort((a, b) => a.startDate.getTime() - b.startDate.getTime());

  // Applications: active guides apply to trips; some get selected (no overlapping trips per guide).
  const applications: GenApplication[] = [];
  const assignments: { tripId: number; guideId: number }[] = [];
  const busy = new Map<number, GenTrip[]>();
  const pool = guides.filter((g) => g.status !== 'Inactief');

  for (const trip of trips) {
    const applicants = r.some(pool, 0, 7);
    const past = trip.endDate < opts.today;
    // Some trips end up only partly staffed, like in real planning.
    const wanted = trip.guidesNeeded === 1 || r.next() < 0.7 ? trip.guidesNeeded : 1;
    const staffed = past || r.next() < 0.6;
    let selected = 0;
    for (const g of applicants) {
      const free = !(busy.get(g.id) ?? []).some((t) => overlaps(t, trip));
      const select = staffed && selected < wanted && free && g.status === 'Actief';
      const status = select
        ? 'Goedgekeurd'
        : past
          ? 'Afgewezen'
          : r.weighted({ Nieuw: 45, 'In behandeling': 35, Afgewezen: 20 });
      const createdAt = addDays(trip.startDate, -r.int(20, 120));
      applications.push({
        guideId: g.id,
        tripId: trip.id,
        status,
        message: r.pick(MESSAGES),
        createdAt: createdAt > opts.today ? addDays(opts.today, -r.int(0, 30)) : createdAt,
      });
      if (select) {
        selected++;
        assignments.push({ tripId: trip.id, guideId: g.id });
        busy.set(g.id, [...(busy.get(g.id) ?? []), trip]);
      }
    }
    trip.status = selected
      ? trip.participants >= trip.capacity
        ? 'Volzet'
        : r.next() < 0.75
          ? 'Bevestigd'
          : 'Optie'
      : past
        ? 'Bevestigd'
        : r.next() < 0.6
          ? 'Begeleider gezocht'
          : 'Optie';
  }

  return { guides, trips, applications, assignments };
}
