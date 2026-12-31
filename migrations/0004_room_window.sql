-- Additive columns letting the owner configure per-room availability hours and max nights
ALTER TABLE "LodgingRoom" ADD COLUMN "availableHours" TEXT NOT NULL DEFAULT '24 hrs (Check-in / Check-out flexible)';
ALTER TABLE "LodgingRoom" ADD COLUMN "maxStayNights" INTEGER NOT NULL DEFAULT 14;
