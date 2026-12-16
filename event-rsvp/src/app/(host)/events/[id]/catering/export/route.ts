import { EventMemberRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { cateringExportCsv } from "@/lib/catering";
import { getEventCatering } from "@/lib/catering-query";
import { getEventAccess, roleAtLeast } from "@/lib/ownership";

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

  const catering = await getEventCatering(id);
  if (!catering) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const csv = cateringExportCsv(catering.summaries, catering.allergies);
  const filename = `${catering.event.title.replace(/[^\w\-]+/g, "_")}_catering.csv`;

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
