-- Additive lodging & rooms tables (zero changes to existing dining tables)
CREATE TABLE IF NOT EXISTS "LodgingRoom" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "marathiName" TEXT NOT NULL DEFAULT '',
    "roomType" TEXT NOT NULL DEFAULT 'AC',
    "maxGuests" INTEGER NOT NULL DEFAULT 2,
    "pricePerNightInr" INTEGER NOT NULL,
    "amenities" TEXT NOT NULL DEFAULT 'WiFi,Hot Water,Parking,TV',
    "description" TEXT NOT NULL DEFAULT '',
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" DATETIME NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "LodgingRoom_code_key" ON "LodgingRoom"("code");

CREATE TABLE IF NOT EXISTS "RoomBooking" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "refCode" TEXT NOT NULL,
    "roomId" INTEGER NOT NULL,
    "guestName" TEXT NOT NULL,
    "guestPhone" TEXT NOT NULL,
    "guestsCount" INTEGER NOT NULL,
    "checkInDate" TEXT NOT NULL,
    "checkOutDate" TEXT NOT NULL,
    "nights" INTEGER NOT NULL,
    "estimatedTotalInr" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "manageTokenHash" TEXT NOT NULL,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "RoomBooking_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "LodgingRoom" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "RoomBooking_refCode_key" ON "RoomBooking"("refCode");
CREATE INDEX IF NOT EXISTS "RoomBooking_room_dates_idx" ON "RoomBooking"("roomId", "status", "checkInDate", "checkOutDate");
CREATE INDEX IF NOT EXISTS "RoomBooking_phone_dates_idx" ON "RoomBooking"("guestPhone", "status", "checkInDate");

-- Seed 4 sample rooms (owner can edit tariffs, names & availability anytime in Admin -> Rooms)
INSERT OR IGNORE INTO "LodgingRoom" ("code", "name", "marathiName", "roomType", "maxGuests", "pricePerNightInr", "amenities", "description", "isAvailable", "sortOrder", "updatedAt") VALUES
  ('R-101', 'Standard Non-AC Room', 'स्टँडर्ड नॉन-एसी रूम', 'NON_AC', 2, 1000, 'Hot Water,WiFi,TV,Parking', 'Clean, comfortable stay for couples or highway travelers stopping overnight in Nighoj.', 1, 1, CURRENT_TIMESTAMP),
  ('R-102', 'Deluxe AC Room', 'डिलक्स एसी रूम', 'AC', 2, 1600, 'AC,WiFi,Hot Water,TV,Parking', 'Air-conditioned room with fresh linen, attached bathroom, and quiet rest after visiting Ranjankhalge.', 1, 2, CURRENT_TIMESTAMP),
  ('R-201', 'Family AC Room', 'फॅमिली एसी रूम', 'FAMILY', 4, 2200, 'AC,WiFi,Hot Water,TV,Parking,Room Service', 'Spacious room designed for families visiting Malganga Devi Temple or attending local functions.', 1, 3, CURRENT_TIMESTAMP),
  ('R-202', 'Group Celebration Suite', 'ग्रुप सेलिब्रेशन रूम', 'FAMILY', 6, 2800, 'AC,WiFi,Hot Water,TV,Parking,Room Service', 'Large suite ideal for wedding guests, groups, and extended family stays with direct meal service.', 1, 4, CURRENT_TIMESTAMP);
