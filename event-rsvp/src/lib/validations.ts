import { z } from "zod";

export const createEventSchema = z.object({
  title: z.string().trim().min(2).max(120),
  eventType: z.enum(["WEDDING", "BIRTHDAY", "CORPORATE"]).default("WEDDING"),
  coupleNames: z.string().trim().max(120).optional().or(z.literal("")),
  city: z.string().trim().max(80).optional().or(z.literal("")),
  startsOn: z.string().optional().or(z.literal("")),
  endsOn: z.string().optional().or(z.literal("")),
  includeDefaults: z.boolean().default(true),
});

export const updateEventDetailsSchema = z.object({
  eventId: z.string().cuid(),
  title: z.string().trim().min(2).max(120),
  coupleNames: z.string().trim().max(120).optional().or(z.literal("")),
  city: z.string().trim().max(80).optional().or(z.literal("")),
  startsOn: z.string().optional().or(z.literal("")),
  endsOn: z.string().optional().or(z.literal("")),
});

export const updateInviteSchema = z.object({
  eventId: z.string().cuid(),
  message: z.string().trim().max(1000).optional().or(z.literal("")),
  posterTheme: z.enum(["marigold", "ink", "jade"]),
  isActive: z.boolean().optional(),
  replyBy: z.string().optional().or(z.literal("")),
  maxPartySize: z.string().optional().or(z.literal("")),
});

export const updateBufferSchema = z.object({
  eventId: z.string().cuid(),
  bufferPercent: z.number().int().min(0).max(25),
});

export const updateCeremonySchema = z.object({
  ceremonyId: z.string().cuid(),
  eventId: z.string().cuid(),
  label: z.string().trim().min(1).max(80).optional(),
  venue: z.string().trim().max(200).optional().or(z.literal("")),
  startsAt: z.string().optional().or(z.literal("")),
  endsAt: z.string().optional().or(z.literal("")),
  hostNotes: z.string().trim().max(400).optional().or(z.literal("")),
  capacity: z.string().optional().or(z.literal("")),
});

export const addCeremonySchema = z.object({
  eventId: z.string().cuid(),
  label: z.string().trim().min(1).max(80),
  type: z
    .enum(["HALDI", "MEHENDI", "SANGEET", "WEDDING", "RECEPTION", "CUSTOM"])
    .default("CUSTOM"),
});

export const ceremonyIdSchema = z.object({
  eventId: z.string().cuid(),
  ceremonyId: z.string().cuid(),
});

export const reorderCeremonySchema = ceremonyIdSchema.extend({
  direction: z.enum(["up", "down"]),
});

export const addEventVendorSchema = z.object({
  eventId: z.string().cuid(),
  vendorId: z.string().cuid(),
  ceremonyId: z.string().cuid().optional().or(z.literal("")),
  hostNote: z.string().trim().max(200).optional().or(z.literal("")),
});

export const eventVendorIdSchema = z.object({
  eventId: z.string().cuid(),
  eventVendorId: z.string().cuid(),
});

export const updateEventVendorSchema = eventVendorIdSchema.extend({
  ceremonyId: z.string().cuid().optional().or(z.literal("")),
  hostNote: z.string().trim().max(200).optional().or(z.literal("")),
});

export const eventIdSchema = z.object({
  eventId: z.string().cuid(),
});

export const guestResponseIdSchema = z.object({
  responseId: z.string().cuid(),
  redirectTo: z.string().trim().max(200).optional().or(z.literal("")),
});

export const updateGuestResponseSchema = z.object({
  responseId: z.string().cuid(),
  respondentName: z.string().trim().min(2).max(100),
  phone: z
    .string()
    .trim()
    .max(20)
    .regex(/^[+0-9\s-]*$/, "Use digits only")
    .optional()
    .or(z.literal("")),
  partySize: z.coerce.number().int().min(1).max(30),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

export const attendanceInputSchema = z.object({
  ceremonyId: z.string().cuid(),
  attending: z.enum(["YES", "NO", "MAYBE"]),
  mealPreference: z
    .enum(["VEG", "NON_VEG", "JAIN", "CHILD", "OTHER"])
    .optional()
    .nullable(),
  allergyNote: z.string().trim().max(200).optional().or(z.literal("")),
});

export const rsvpSchema = z.object({
  token: z.string().min(16).max(64),
  respondentName: z.string().trim().min(2).max(100),
  phone: z
    .string()
    .trim()
    .max(20)
    .regex(/^[+0-9\s-]*$/, "Use digits only")
    .optional()
    .or(z.literal("")),
  partySize: z.number().int().min(1).max(30),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
  attendances: z.array(attendanceInputSchema).min(1),
});

export const updateGuestAttendancesSchema = z.object({
  responseId: z.string().cuid(),
  attendances: z.array(attendanceInputSchema).min(1),
});

export const createGuestResponseSchema = z.object({
  eventId: z.string().cuid(),
  respondentName: z.string().trim().min(2).max(100),
  phone: z
    .string()
    .trim()
    .max(20)
    .regex(/^[+0-9\s-]*$/, "Use digits only")
    .optional()
    .or(z.literal("")),
  partySize: z.coerce.number().int().min(1).max(30),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
  attendances: z.array(attendanceInputSchema).min(1),
});

export const importGuestResponsesSchema = z.object({
  eventId: z.string().cuid(),
  csv: z.string().min(1).max(400_000),
});

export const loginSchema = z.object({
  username: z.string().trim().min(1).max(120),
  password: z.string().min(1).max(128),
  callbackUrl: z.string().trim().max(200).optional().or(z.literal("")),
});

export const registerSchema = z.object({
  username: z.string().trim().min(3).max(32),
  password: z.string().min(8).max(128),
  confirmPassword: z.string().min(8).max(128),
  name: z.string().trim().max(80).optional().or(z.literal("")),
  email: z.string().trim().email().max(120).optional().or(z.literal("")),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().max(128).optional().or(z.literal("")),
  newPassword: z.string().min(8).max(128),
  confirmPassword: z.string().min(8).max(128),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type RsvpInput = z.infer<typeof rsvpSchema>;
