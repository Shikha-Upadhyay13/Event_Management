import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { cateringToCsv } from "@/lib/catering";
import { getEventCatering } from "@/lib/catering-query";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const catering = await getEventCatering(id);
  if (!catering || catering.event.hostId !== session.user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const csv = cateringToCsv(catering.summaries);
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
