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
    <div className="mx-auto max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>Create a wedding</CardTitle>
          <CardDescription>
            We set up the usual Indian ceremonies and an invite link you can share
            on WhatsApp.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CreateEventForm />
        </CardContent>
      </Card>
    </div>
  );
}
