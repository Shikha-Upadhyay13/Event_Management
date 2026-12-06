import { redirect } from "next/navigation";

export default async function InviteRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  // Invite editing now lives in the event workspace Invite tab.
  redirect(`/events/${id}`);
}
