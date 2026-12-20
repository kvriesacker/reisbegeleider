// Fills the database with fictional demo data: the hand-written records from the original dashboard
// mockup, plus generated guides and trips up to 250 of each (see generate.ts).
// Wipes Guide/Trip/Application first, so only run it against a dev or demo database.
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { generateDemoData } from './generate.js';

const TOTAL = 250;

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const guides = [
  { id: 1, name: 'Lotte Vermeulen', email: 'lotte.v@voorbeeld.be', phone: '+32 400 00 01 11', address: 'Voorbeeldstraat 12, 2000 Antwerpen', languages: ['NL', 'EN', 'FR'], countries: ['Italië', 'Spanje', 'Marokko'], skills: ['Wandelen', 'EHBO'], status: 'Actief', rating: 4.8, tripsLed: 14, docsComplete: 3 },
  { id: 2, name: 'Bram De Smet', email: 'bram.ds@voorbeeld.be', phone: '+32 400 00 02 22', address: 'Testlaan 8, 9000 Gent', languages: ['NL', 'EN', 'DE'], countries: ['Oostenrijk', 'Zwitserland'], skills: ['Skiën', 'Fietsen'], status: 'Actief', rating: 4.6, tripsLed: 9, docsComplete: 4 },
  { id: 3, name: 'Sara El Amrani', email: 'sara.ea@voorbeeld.be', phone: '+32 400 00 03 33', address: 'Demoplein 3, 1000 Brussel', languages: ['NL', 'FR', 'AR', 'EN'], countries: ['Marokko', 'Jordanië', 'Egypte'], skills: ['Woestijntrek', 'EHBO'], status: 'Actief', rating: 4.9, tripsLed: 21, docsComplete: 4 },
  { id: 4, name: 'Tom Peeters', email: 'tom.p@voorbeeld.be', phone: '+32 400 00 04 44', address: 'Fictieweg 41, 3000 Leuven', languages: ['NL', 'EN'], countries: ['IJsland', 'Noorwegen'], skills: ['Kajak', 'Wandelen'], status: 'Documenten ontbreken', rating: 4.3, tripsLed: 5, docsComplete: 2 },
  { id: 5, name: 'Ines Wouters', email: 'ines.w@voorbeeld.be', phone: '+32 400 00 05 55', address: 'Proefstraat 77, 8000 Brugge', languages: ['NL', 'EN', 'ES'], countries: ['Peru', 'Costa Rica', 'Spanje'], skills: ['Duiken', 'Wandelen'], status: 'Actief', rating: 4.7, tripsLed: 12, docsComplete: 4 },
  { id: 6, name: 'Kobe Janssens', email: 'kobe.j@voorbeeld.be', phone: '+32 400 00 06 66', address: 'Mockstraat 5, 3500 Hasselt', languages: ['NL', 'EN', 'FR'], countries: ['Frankrijk', 'Kroatië'], skills: ['Klimmen', 'Raften'], status: 'Nieuw', rating: null, tripsLed: 0, docsComplete: 1 },
  { id: 7, name: 'Noor Claes', email: 'noor.c@voorbeeld.be', phone: '+32 400 00 07 77', address: 'Schetslaan 19, 2800 Mechelen', languages: ['NL', 'EN', 'IT'], countries: ['Italië', 'Griekenland'], skills: ['Fietsen', 'EHBO'], status: 'Actief', rating: 4.5, tripsLed: 8, docsComplete: 4 },
  { id: 8, name: 'Milan Maes', email: 'milan.m@voorbeeld.be', phone: '+32 400 00 08 88', address: 'Dummyweg 2, 2300 Turnhout', languages: ['NL', 'EN'], countries: ['Schotland', 'Ierland'], skills: ['Wandelen'], status: 'Inactief', rating: 4.1, tripsLed: 3, docsComplete: 3 },
];

const trips = [
  { id: 101, name: 'Toscane te voet', destination: 'Italië', startDate: '2027-04-10', endDate: '2027-04-17', participants: 16, capacity: 18, guides: [1], status: 'Bevestigd', type: 'Groepsreis' },
  { id: 102, name: 'Atlas & woestijn', destination: 'Marokko', startDate: '2027-03-20', endDate: '2027-03-29', participants: 12, capacity: 14, guides: [3], status: 'Bevestigd', type: 'Groepsreis' },
  { id: 103, name: 'Fjorden per kajak', destination: 'Noorwegen', startDate: '2027-06-05', endDate: '2027-06-13', participants: 7, capacity: 12, guides: [], status: 'Begeleider gezocht', type: 'Avontuur' },
  { id: 104, name: 'Saboteurweekend', destination: 'Ardennen', startDate: '2027-05-21', endDate: '2027-05-23', participants: 10, capacity: 10, guides: [6], status: 'Volzet', type: 'Privé' },
  { id: 105, name: 'Andes trekking', destination: 'Peru', startDate: '2027-07-02', endDate: '2027-07-18', participants: 11, capacity: 14, guides: [5], status: 'Bevestigd', type: 'Avontuur' },
  { id: 106, name: 'Alpen op de fiets', destination: 'Oostenrijk', startDate: '2027-06-21', endDate: '2027-06-28', participants: 9, capacity: 16, guides: [2], guidesNeeded: 2, status: 'Optie', type: 'Groepsreis' },
  { id: 107, name: 'Griekse eilanden', destination: 'Griekenland', startDate: '2027-05-08', endDate: '2027-05-16', participants: 15, capacity: 16, guides: [7], status: 'Bevestigd', type: 'Groepsreis' },
  { id: 108, name: 'Highlands hike', destination: 'Schotland', startDate: '2027-08-14', endDate: '2027-08-21', participants: 4, capacity: 12, guides: [], status: 'Begeleider gezocht', type: 'Groepsreis' },
  { id: 109, name: 'Jordanië & Petra', destination: 'Jordanië', startDate: '2027-10-09', endDate: '2027-10-17', participants: 6, capacity: 14, guides: [], status: 'Optie', type: 'Groepsreis' },
  { id: 110, name: 'Kroatië per raft', destination: 'Kroatië', startDate: '2027-07-24', endDate: '2027-07-31', participants: 13, capacity: 14, guides: [6, 4], guidesNeeded: 2, status: 'Bevestigd', type: 'Avontuur' },
];

const applications = [
  { guideId: 3, tripId: 109, createdAt: '2026-12-18', status: 'Nieuw', message: 'Ervaring in Jordanië, spreek Arabisch.' },
  { guideId: 4, tripId: 103, createdAt: '2026-12-17', status: 'Nieuw', message: 'Kajakinstructeur sinds 2021.' },
  { guideId: 8, tripId: 108, createdAt: '2026-12-15', status: 'In behandeling', message: 'Ken de West Highland Way goed.' },
  { guideId: 2, tripId: 103, createdAt: '2026-12-14', status: 'In behandeling', message: 'Beschikbaar hele juni.' },
  { guideId: 7, tripId: 109, createdAt: '2026-12-12', status: 'Goedgekeurd', message: 'Reserve indien nodig.' },
  { guideId: 6, tripId: 108, createdAt: '2026-12-10', status: 'Afgewezen', message: 'Overlapt met andere reis.' },
  { guideId: 1, tripId: 106, createdAt: '2026-12-09', status: 'Nieuw', message: 'Graag tweede begeleider.' },
];

async function main() {
  await prisma.application.deleteMany();
  await prisma.trip.deleteMany();
  await prisma.guide.deleteMany();

  await prisma.guide.createMany({ data: guides });
  await prisma.guide.update({
    where: { id: 1 },
    data: {
      birthDate: new Date('1991-05-14'),
      shirtSize: 'M',
      emergencyName: 'Contact Voorbeeld',
      emergencyPhone: '+32 400 00 99 99',
    },
  });
  for (const { guides: g, startDate, endDate, ...t } of trips) {
    await prisma.trip.create({
      data: {
        ...t,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        guides: { connect: g.map((id) => ({ id })) },
      },
    });
  }
  await prisma.application.createMany({
    data: applications.map((a) => ({ ...a, createdAt: new Date(a.createdAt) })),
  });

  // Generated data. Its applications only touch generated trips, so the hand-written cases stay as they are.
  const extra = generateDemoData({
    guideIds: Array.from({ length: TOTAL - guides.length }, (_, i) => 1 + guides.length + i),
    tripIds: Array.from({ length: TOTAL - trips.length }, (_, i) => 111 + i),
    today: new Date(new Date().toISOString().slice(0, 10)),
  });
  await prisma.guide.createMany({ data: extra.guides });
  await prisma.trip.createMany({ data: extra.trips });
  await prisma.application.createMany({ data: extra.applications });
  // Implicit many-to-many table: A = Guide id, B = Trip id (models sorted by name).
  for (let i = 0; i < extra.assignments.length; i += 500) {
    const chunk = extra.assignments.slice(i, i + 500);
    await prisma.$executeRawUnsafe(
      `INSERT INTO "_TripGuides" ("A", "B") VALUES ${chunk.map((a) => `(${Number(a.guideId)}, ${Number(a.tripId)})`).join(', ')}`,
    );
  }

  // Explicit ids were inserted, so move the sequences past them.
  for (const table of ['Guide', 'Trip', 'Application']) {
    await prisma.$executeRawUnsafe(
      `SELECT setval(pg_get_serial_sequence('"${table}"', 'id'), (SELECT COALESCE(MAX(id), 1) FROM "${table}"))`,
    );
  }
  console.log(
    `Seeded ${guides.length + extra.guides.length} guides, ${trips.length + extra.trips.length} trips, ` +
      `${applications.length + extra.applications.length} applications, ${extra.assignments.length} generated assignments.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
