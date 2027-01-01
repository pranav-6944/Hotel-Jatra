-- CreateTable
CREATE TABLE "RestaurantSettings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT DEFAULT 1,
    "name" TEXT NOT NULL DEFAULT 'Hotel Jatra',
    "marathiName" TEXT NOT NULL DEFAULT 'हॉटेल जत्रा',
    "tagline" TEXT NOT NULL DEFAULT 'Authentic Maharashtrian Family Kitchen & Thali House',
    "ownerName" TEXT NOT NULL DEFAULT 'Hotel Jatra Management',
    "phoneDisplay" TEXT NOT NULL DEFAULT '+91 88055 67456',
    "phoneTel" TEXT NOT NULL DEFAULT '+918805567456',
    "whatsappNumber" TEXT NOT NULL DEFAULT '918805567456',
    "addressLine1" TEXT NOT NULL DEFAULT 'Near Mulika Devi College, Parner Road (MH SH 51)',
    "addressLine2" TEXT NOT NULL DEFAULT 'Nighoj, Tal. Parner, Dist. Ahilyanagar, Maharashtra',
    "hoursDisplay" TEXT NOT NULL DEFAULT 'Open Daily · 11:00 AM – 12:00 AM',
    "homeDeliveryNote" TEXT NOT NULL DEFAULT 'Home Delivery available around Nighoj via WhatsApp (confirm charges & area)',
    "logoUrl" TEXT NOT NULL DEFAULT '/images/hotel-jatra-logo.webp',
    "rating" TEXT NOT NULL DEFAULT '4.4',
    "reviewCount" TEXT NOT NULL DEFAULT '400+',
    "googleMapsUrl" TEXT NOT NULL DEFAULT 'https://www.google.com/maps/search/?api=1&query=Hotel+Jatra+Nighoj+Parner+Ahilyanagar+Maharashtra',
    "googleMapsEmbedUrl" TEXT NOT NULL DEFAULT 'https://maps.google.com/maps?q=Hotel+Jatra+Nighoj+Parner+Ahilyanagar+Maharashtra&t=&z=15&ie=UTF8&iwloc=&output=embed',
    "googleReviewUrl" TEXT NOT NULL DEFAULT 'https://www.google.com/maps/search/?api=1&query=Hotel+Jatra+Nighoj+Parner+Ahilyanagar+Maharashtra',
    "isSamplePricing" BOOLEAN NOT NULL DEFAULT true,
    "maxAdvanceHours" INTEGER NOT NULL DEFAULT 24,
    "slotDurationMin" INTEGER NOT NULL DEFAULT 90,
    "gracePeriodMin" INTEGER NOT NULL DEFAULT 20,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "MenuCategory" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "marathiName" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0
);

-- CreateTable
CREATE TABLE "MenuItem" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "slug" TEXT NOT NULL,
    "categoryId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "marathiName" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "priceInr" INTEGER NOT NULL,
    "dietType" TEXT NOT NULL,
    "spiceLevel" INTEGER NOT NULL DEFAULT 1,
    "isSignature" BOOLEAN NOT NULL DEFAULT false,
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "MenuItem_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "MenuCategory" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DiningTable" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "zone" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL,
    "gridRow" INTEGER NOT NULL DEFAULT 1,
    "gridCol" INTEGER NOT NULL DEFAULT 1,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "manualStatus" TEXT NOT NULL DEFAULT 'OPEN',
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Reservation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "refCode" TEXT NOT NULL,
    "tableId" INTEGER NOT NULL,
    "guestName" TEXT NOT NULL,
    "guestPhone" TEXT NOT NULL,
    "partySize" INTEGER NOT NULL,
    "startAt" DATETIME NOT NULL,
    "endAt" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "manageTokenHash" TEXT NOT NULL,
    "kidsMildOption" BOOLEAN NOT NULL DEFAULT false,
    "celebrationSetup" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Reservation_tableId_fkey" FOREIGN KEY ("tableId") REFERENCES "DiningTable" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BookingEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "reservationId" TEXT NOT NULL,
    "actor" TEXT NOT NULL,
    "fromStatus" TEXT NOT NULL,
    "toStatus" TEXT NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BookingEvent_reservationId_fkey" FOREIGN KEY ("reservationId") REFERENCES "Reservation" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AdminUser" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'OWNER',
    "passwordHash" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "MenuCategory_slug_key" ON "MenuCategory"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "MenuItem_slug_key" ON "MenuItem"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "DiningTable_code_key" ON "DiningTable"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Reservation_refCode_key" ON "Reservation"("refCode");

-- CreateIndex
CREATE INDEX "Reservation_guestPhone_status_startAt_idx" ON "Reservation"("guestPhone", "status", "startAt");

-- CreateIndex
CREATE INDEX "Reservation_tableId_startAt_endAt_status_idx" ON "Reservation"("tableId", "startAt", "endAt", "status");

-- CreateIndex
CREATE INDEX "Reservation_status_startAt_idx" ON "Reservation"("status", "startAt");

-- CreateIndex
CREATE UNIQUE INDEX "AdminUser_email_key" ON "AdminUser"("email");

