import { CeremonyType, EventType } from "@prisma/client";

export type DefaultCeremony = {
  type: CeremonyType;
  label: string;
  sortOrder: number;
};

export const DEFAULT_WEDDING_CEREMONIES: DefaultCeremony[] = [
  { type: CeremonyType.HALDI, label: "Haldi", sortOrder: 0 },
  { type: CeremonyType.MEHENDI, label: "Mehendi", sortOrder: 1 },
  { type: CeremonyType.SANGEET, label: "Sangeet", sortOrder: 2 },
  { type: CeremonyType.WEDDING, label: "Wedding", sortOrder: 3 },
  { type: CeremonyType.RECEPTION, label: "Reception", sortOrder: 4 },
];

export const DEFAULT_BIRTHDAY_SEGMENTS: DefaultCeremony[] = [
  { type: CeremonyType.CUSTOM, label: "Celebration", sortOrder: 0 },
  { type: CeremonyType.CUSTOM, label: "Cake & snacks", sortOrder: 1 },
  { type: CeremonyType.CUSTOM, label: "Dinner", sortOrder: 2 },
];

export const DEFAULT_CORPORATE_SEGMENTS: DefaultCeremony[] = [
  { type: CeremonyType.CUSTOM, label: "Registration", sortOrder: 0 },
  { type: CeremonyType.CUSTOM, label: "Main session", sortOrder: 1 },
  { type: CeremonyType.CUSTOM, label: "Lunch", sortOrder: 2 },
  { type: CeremonyType.CUSTOM, label: "Networking", sortOrder: 3 },
];

export const CEREMONY_LABELS: Record<CeremonyType, string> = {
  HALDI: "Haldi",
  MEHENDI: "Mehendi",
  SANGEET: "Sangeet",
  WEDDING: "Wedding",
  RECEPTION: "Reception",
  CUSTOM: "Custom",
};

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  WEDDING: "Wedding",
  BIRTHDAY: "Birthday",
  CORPORATE: "Corporate",
};

export const EVENT_TYPE_OPTIONS: Array<{
  id: EventType;
  label: string;
  description: string;
  defaultTitleHint: string;
  peopleLabel: string;
  peoplePlaceholder: string;
  dateLabel: string;
  segmentsBlurb: string;
}> = [
  {
    id: EventType.WEDDING,
    label: "Wedding",
    description: "Haldi through reception with household food prefs.",
    defaultTitleHint: "Ananya & Rohan’s wedding",
    peopleLabel: "Couple names (optional)",
    peoplePlaceholder: "Ananya & Rohan",
    dateLabel: "Wedding week start (optional)",
    segmentsBlurb: "Adds Haldi, Mehendi, Sangeet, Wedding, and Reception.",
  },
  {
    id: EventType.BIRTHDAY,
    label: "Birthday",
    description: "Celebration, cake, and dinner counts for the party.",
    defaultTitleHint: "Aarav’s 30th birthday",
    peopleLabel: "Celebrant (optional)",
    peoplePlaceholder: "Aarav",
    dateLabel: "Party date (optional)",
    segmentsBlurb: "Adds Celebration, Cake & snacks, and Dinner.",
  },
  {
    id: EventType.CORPORATE,
    label: "Corporate",
    description: "Sessions and meals for offsites, launches, or town halls.",
    defaultTitleHint: "GatherCount offsite 2026",
    peopleLabel: "Host / team (optional)",
    peoplePlaceholder: "People Ops",
    dateLabel: "Event date (optional)",
    segmentsBlurb: "Adds Registration, Main session, Lunch, and Networking.",
  },
];

export function defaultCeremoniesForEventType(
  eventType: EventType,
): DefaultCeremony[] {
  switch (eventType) {
    case EventType.BIRTHDAY:
      return DEFAULT_BIRTHDAY_SEGMENTS;
    case EventType.CORPORATE:
      return DEFAULT_CORPORATE_SEGMENTS;
    case EventType.WEDDING:
    default:
      return DEFAULT_WEDDING_CEREMONIES;
  }
}

export function defaultInviteMessage(input: {
  eventType: EventType;
  peopleNames?: string | null;
}) {
  const names = input.peopleNames?.trim();
  switch (input.eventType) {
    case EventType.BIRTHDAY:
      return names
        ? `You are invited to celebrate ${names}. Tell us if you can make it and what your household prefers to eat.`
        : "You are invited to the birthday celebration. Please RSVP with headcount and food preferences.";
    case EventType.CORPORATE:
      return names
        ? `You are invited to ${names}'s event. Please confirm attendance and meal preference for catering.`
        : "You are invited. Please confirm which sessions you will attend and your meal preference.";
    case EventType.WEDDING:
    default:
      return names
        ? `You are invited to celebrate ${names}.`
        : "You are invited. Please tell us if you can join, and what your household prefers to eat.";
  }
}

export function defaultPosterTheme(eventType: EventType) {
  switch (eventType) {
    case EventType.BIRTHDAY:
      return "jade" as const;
    case EventType.CORPORATE:
      return "ink" as const;
    default:
      return "marigold" as const;
  }
}

export const POSTER_THEMES = [
  { id: "marigold", label: "Marigold" },
  { id: "ink", label: "Ink & ivory" },
  { id: "jade", label: "Jade" },
] as const;

export type PosterThemeId = (typeof POSTER_THEMES)[number]["id"];
