import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { CreateEventForm } from "@/components/host/create-event-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default async function NewEventPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login?callbackUrl=/events/new");
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Card>
        <CardHeader>
          <CardTitle>Create an event</CardTitle>
          <CardDescription>
            Choose wedding, birthday, or corporate. We seed the right segments
            and an invite link you can share on WhatsApp.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CreateEventForm />
        </CardContent>
      </Card>
    </div>
  );
}
