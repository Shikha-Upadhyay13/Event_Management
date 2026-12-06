import { CeremonyType } from "@prisma/client";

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

export const CEREMONY_LABELS: Record<CeremonyType, string> = {
  HALDI: "Haldi",
  MEHENDI: "Mehendi",
  SANGEET: "Sangeet",
  WEDDING: "Wedding",
  RECEPTION: "Reception",
  CUSTOM: "Custom",
};

export const POSTER_THEMES = [
  { id: "marigold", label: "Marigold" },
  { id: "ink", label: "Ink & ivory" },
  { id: "jade", label: "Jade" },
] as const;

export type PosterThemeId = (typeof POSTER_THEMES)[number]["id"];
