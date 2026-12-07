-- Unique household per invite when phone is present (edit-reply upsert).
CREATE UNIQUE INDEX "GuestResponse_inviteId_phone_key"
ON "GuestResponse" ("inviteId", "phone")
WHERE "phone" IS NOT NULL;
