// Shapes returned by the NestJS API (apps/api). Keep in sync with apps/api/prisma/schema.prisma.

export interface GuideSummary {
  id: number;
  name: string;
  phone?: string | null;
}

export interface Guide extends GuideSummary {
  email: string;
  address: string | null;
  languages: string[];
  countries: string[];
  skills: string[];
  status: string;
  rating: number | null;
  tripsLed: number;
  docsComplete: number;
}

export interface Trip {
  id: number;
  name: string;
  destination: string;
  type: string;
  startDate: string;
  endDate: string;
  participants: number;
  capacity: number;
  status: string;
  guides: GuideSummary[];
}

export interface Application {
  id: number;
  status: ApplicationStatus;
  message: string | null;
  createdAt: string;
  guide: GuideSummary;
  trip: { id: number; name: string; startDate: string };
}

export interface TripDetail extends Trip {
  applications: (Omit<Application, 'trip'>)[];
}

export interface GuideDetail extends Guide {
  trips: Omit<Trip, 'guides'>[];
}

export const APPLICATION_STATUSES = ['Nieuw', 'In behandeling', 'Goedgekeurd', 'Afgewezen'] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];
