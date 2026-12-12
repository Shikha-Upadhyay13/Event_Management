"use client";

import { useActionState } from "react";
import {
  inviteEventMemberAction,
  removeEventMemberAction,
  transferEventHostAction,
  updateEventMemberRoleAction,
} from "@/actions/team";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";

type Member = {
  id: string;
  role: "OWNER" | "EDITOR" | "VIEWER";
  user: { id: string; email: string; name: string | null };
};

export function EventTeamPanel({
  eventId,
  members,
  currentUserId,
  canManage,
  hostId,
}: {
  eventId: string;
  members: Member[];
  currentUserId: string;
  canManage: boolean;
  hostId: string;
}) {
  const [inviteState, inviteAction] = useActionState(
    inviteEventMemberAction,
    null,
  );
  const [roleState, roleAction] = useActionState(
    updateEventMemberRoleAction,
    null,
  );
  const [removeState, removeAction] = useActionState(
    removeEventMemberAction,
    null,
  );
  const [transferState, transferAction] = useActionState(
    transferEventHostAction,
    null,
  );

  const isPrimaryHost = currentUserId === hostId;
  const transferCandidates = members.filter(
    (member) =>
      member.user.id !== hostId &&
      (member.role === "EDITOR" || member.role === "OWNER"),
  );

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-5 py-5 shadow-[var(--shadow-sm)]">
        <h2 className="font-[family-name:var(--font-display)] text-xl">
          Team
        </h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Owners manage the roster. The primary host owns the event record —
          transfer that before deleting your account if guests should keep
          access.
        </p>

        <ul className="mt-5 divide-y divide-[var(--border)]">
          {members.map((member) => {
            const isHost = member.user.id === hostId;
            const isSelf = member.user.id === currentUserId;
            return (
              <li
                key={member.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-medium text-[var(--foreground)]">
                    {member.user.name || member.user.email}
                    {isSelf ? " · you" : ""}
                    {isHost ? " · primary host" : ""}
                  </p>
                  <p className="text-sm text-[var(--muted)]">
                    {member.user.email}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {canManage && !isHost ? (
                    <>
                      <form
                        action={roleAction}
                        className="flex items-center gap-2"
                      >
                        <input type="hidden" name="eventId" value={eventId} />
                        <input
                          type="hidden"
                          name="memberId"
                          value={member.id}
                        />
                        <select
                          name="role"
                          defaultValue={member.role}
                          className="h-9 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 text-sm"
                        >
                          <option value="OWNER">Owner</option>
                          <option value="EDITOR">Editor</option>
                          <option value="VIEWER">Viewer</option>
                        </select>
                        <SubmitButton
                          size="sm"
                          variant="outline"
                          pendingLabel="…"
                        >
                          Save
                        </SubmitButton>
                      </form>
                      <form action={removeAction}>
                        <input type="hidden" name="eventId" value={eventId} />
                        <input
                          type="hidden"
                          name="memberId"
                          value={member.id}
                        />
                        <Button type="submit" size="sm" variant="danger">
                          Remove
                        </Button>
                      </form>
                    </>
                  ) : (
                    <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-semibold tracking-wide text-[var(--foreground)] uppercase">
                      {isHost ? "primary host" : member.role.toLowerCase()}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        {roleState?.error ? (
          <FormMessage message={roleState.error} tone="error" />
        ) : null}
        {roleState?.ok && roleState.message ? (
          <FormMessage message={roleState.message} />
        ) : null}
        {removeState?.error ? (
          <FormMessage message={removeState.error} tone="error" />
        ) : null}
        {removeState?.ok && removeState.message ? (
          <FormMessage message={removeState.message} />
        ) : null}
      </div>

      {isPrimaryHost && canManage ? (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-5 py-5 shadow-[var(--shadow-sm)]">
          <h3 className="font-[family-name:var(--font-display)] text-lg">
            Transfer primary host
          </h3>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Move event ownership to a co-host. You stay on the team as an
            editor. Do this before deleting your account if the event should
            survive.
          </p>
          {transferCandidates.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--muted)]">
              Invite an editor or owner first, then transfer to them.
            </p>
          ) : (
            <form
              action={transferAction}
              className="mt-4 flex flex-wrap items-end gap-3"
              onSubmit={(event) => {
                if (
                  !window.confirm(
                    "Transfer primary host? You will become an editor on this event.",
                  )
                ) {
                  event.preventDefault();
                }
              }}
            >
              <input type="hidden" name="eventId" value={eventId} />
              <div className="min-w-[14rem] flex-1">
                <Label htmlFor="transfer-member">New primary host</Label>
                <select
                  id="transfer-member"
                  name="memberId"
                  required
                  className="mt-1.5 flex h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
                  defaultValue=""
                >
                  <option value="" disabled>
                    Select teammate
                  </option>
                  {transferCandidates.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.user.name || member.user.email} ·{" "}
                      {member.role.toLowerCase()}
                    </option>
                  ))}
                </select>
              </div>
              <SubmitButton pendingLabel="Transferring…">
                Transfer ownership
              </SubmitButton>
            </form>
          )}
          {transferState?.error ? (
            <div className="mt-3">
              <FormMessage message={transferState.error} tone="error" />
            </div>
          ) : null}
          {transferState?.ok && transferState.message ? (
            <div className="mt-3">
              <FormMessage message={transferState.message} />
            </div>
          ) : null}
        </div>
      ) : null}

      {canManage ? (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-5 py-5 shadow-[var(--shadow-sm)]">
          <h3 className="font-[family-name:var(--font-display)] text-lg">
            Invite co-host
          </h3>
          <p className="mt-1 text-sm text-[var(--muted)]">
            They must already have signed into GatherCount with that email.
          </p>
          <form
            action={inviteAction}
            className="mt-4 grid gap-3 sm:grid-cols-[1fr_8rem_auto]"
          >
            <input type="hidden" name="eventId" value={eventId} />
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                required
                placeholder="cohost@example.com"
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="role">Role</Label>
              <select
                id="role"
                name="role"
                defaultValue="EDITOR"
                className="mt-1.5 flex h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
              >
                <option value="EDITOR">Editor</option>
                <option value="VIEWER">Viewer</option>
              </select>
            </div>
            <div className="flex items-end">
              <SubmitButton pendingLabel="Inviting…">Invite</SubmitButton>
            </div>
          </form>
          {inviteState?.error ? (
            <div className="mt-3">
              <FormMessage message={inviteState.error} tone="error" />
            </div>
          ) : null}
          {inviteState?.ok && inviteState.message ? (
            <div className="mt-3">
              <FormMessage message={inviteState.message} />
            </div>
          ) : null}
        </div>
      ) : (
        <p className="text-sm text-[var(--muted)]">
          Only owners can invite or remove teammates.
        </p>
      )}
    </div>
  );
}
