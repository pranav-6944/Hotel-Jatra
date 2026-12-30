-- Additive table storing the salted scrypt hash of the owner's staff invite code
CREATE TABLE IF NOT EXISTS "StaffInviteCode" (
    "id" INTEGER NOT NULL PRIMARY KEY CHECK (id = 1),
    "codeHash" TEXT NOT NULL,
    "updatedBy" INTEGER NOT NULL,
    "updatedAt" DATETIME NOT NULL
);
