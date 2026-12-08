-- CreateEnum
CREATE TYPE "EventType" AS ENUM ('WEDDING', 'BIRTHDAY', 'CORPORATE');

-- AlterTable
ALTER TABLE "Event" ADD COLUMN "eventType" "EventType" NOT NULL DEFAULT 'WEDDING';

-- CreateIndex
CREATE INDEX "Event_eventType_idx" ON "Event"("eventType");
