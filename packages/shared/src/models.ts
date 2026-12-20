// Shapes returned by the NestJS API (apps/api). Keep in sync with apps/api/prisma/schema.prisma.

export interface GuideSummary {
  id: number;
  name: string;
  phone?: string | null;
}

export interface Guide extends GuideSummary {
  email: string;
  address: string | null;
  birthDate: string | null;
  shirtSize: string | null;
  emergencyName: string | null;
  emergencyPhone: string | null;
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
  /** How many guides the trip needs. */
  guidesNeeded: number;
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

/** A guide with the trips they're already selected for. */
export interface GuideWithTrips extends GuideSummary {
  trips: { id: number; name: string; startDate: string; endDate: string }[];
}

export interface TripDetail extends Omit<Trip, 'guides'> {
  guides: GuideWithTrips[];
  applications: (Omit<Application, 'trip' | 'guide'> & { guide: GuideWithTrips })[];
}

export interface GuideDetail extends Guide {
  trips: Omit<Trip, 'guides'>[];
  applications: Omit<Application, 'guide'>[];
}

/** Body of PATCH /api/guides/:id. birthDate as YYYY-MM-DD. */
export type GuideUpdate = Partial<
  Pick<Guide, 'name' | 'email' | 'phone' | 'address' | 'shirtSize' | 'emergencyName' | 'emergencyPhone' | 'languages' | 'countries' | 'skills'> & {
    birthDate: string | null;
  }
>;

export const APPLICATION_STATUSES = ['Nieuw', 'In behandeling', 'Goedgekeurd', 'Afgewezen'] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

/** GET /api/planning: data for the trips × guides planning grid. */
export interface Planning {
  trips: PlanningTrip[];
  guides: { id: number; name: string; status: string }[];
  applications: PlanningApplication[];
}

export interface PlanningTrip {
  id: number;
  name: string;
  destination: string;
  startDate: string;
  endDate: string;
  status: string;
  guidesNeeded: number;
  /** Guides selected for this trip. */
  guideIds: number[];
}

export interface PlanningApplication {
  id: number;
  tripId: number;
  guideId: number;
  status: ApplicationStatus;
}

/** Response of PUT/DELETE /api/trips/:tripId/guides/:guideId. */
export interface AssignmentResult {
  tripId: number;
  guideIds: number[];
  application: { id: number; status: ApplicationStatus } | null;
}
