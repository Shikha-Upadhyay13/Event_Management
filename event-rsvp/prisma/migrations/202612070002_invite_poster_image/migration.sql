-- Optional AI-generated invite poster bytes (Gemini).
ALTER TABLE "Invite" ADD COLUMN "posterImage" BYTEA;
ALTER TABLE "Invite" ADD COLUMN "posterMimeType" TEXT;
