import { EventMemberRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { withDbRetry } from "@/lib/db";
import { getEventAccess, roleAtLeast } from "@/lib/ownership";
import { prisma } from "@/lib/prisma";
import { repliesToCsv } from "@/lib/replies-csv";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const access = await getEventAccess(id, session.user.id);
  if (!access || !roleAtLeast(access.role, EventMemberRole.VIEWER)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const event = await withDbRetry(() =>
    prisma.event.findUnique({
      where: { id },
      select: {
        title: true,
        ceremonies: {
          orderBy: { sortOrder: "asc" },
          select: { id: true, label: true },
        },
        invite: {
          select: {
            responses: {
              orderBy: { createdAt: "asc" },
              select: {
                respondentName: true,
                phone: true,
                partySize: true,
                notes: true,
                updatedAt: true,
                attendances: {
                  select: {
                    ceremonyId: true,
                    attending: true,
                    mealPreference: true,
                    allergyNote: true,
                  },
                },
              },
            },
          },
        },
      },
    }),
  );

  if (!event) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const ceremonyLabel = new Map(
    event.ceremonies.map((ceremony) => [ceremony.id, ceremony.label] as const),
  );

  const csv = repliesToCsv(
    (event.invite?.responses ?? []).map((response) => ({
      respondentName: response.respondentName,
      phone: response.phone,
      partySize: response.partySize,
      notes: response.notes,
      updatedAt: response.updatedAt,
      attendances: response.attendances.map((attendance) => ({
        ceremonyLabel:
          ceremonyLabel.get(attendance.ceremonyId) ?? "Ceremony",
        attending: attendance.attending,
        mealPreference: attendance.mealPreference,
        allergyNote: attendance.allergyNote,
      })),
    })),
  );

  const filename = `${event.title.replace(/[^\w\-]+/g, "_")}_guest_list.csv`;

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
