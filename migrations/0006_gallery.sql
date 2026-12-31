CREATE TABLE IF NOT EXISTS "GalleryItem" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "kind" TEXT NOT NULL CHECK ("kind" IN ('photo', 'video')),
  "title" TEXT NOT NULL,
  "marathi" TEXT NOT NULL DEFAULT '',
  "category" TEXT NOT NULL DEFAULT 'Thalis & Curries',
  "caption" TEXT NOT NULL DEFAULT '',
  "src" TEXT NOT NULL DEFAULT '',
  "youtubeEmbedUrl" TEXT NOT NULL DEFAULT '',
  "mp4Url" TEXT NOT NULL DEFAULT '',
  "r2Key" TEXT NOT NULL DEFAULT '',
  "featuredInCarousel" INTEGER NOT NULL DEFAULT 0,
  "sortOrder" INTEGER NOT NULL DEFAULT 10,
  "createdAt" TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO "GalleryItem" ("id", "kind", "title", "marathi", "category", "caption", "src", "featuredInCarousel", "sortOrder") VALUES
  (1, 'photo', 'Copper Handi Family Feast', 'तांब्याच्या हंडीतील अस्सल जेवण', 'Thalis & Curries', 'Representative culinary spread — rich masala gravies served warm with fresh flatbread.', '/images/hero-feast.jpg', 1, 1),
  (2, 'photo', 'Traditional Maharashtrian Thali', 'पारंपरिक थाळी', 'Thalis & Curries', 'Representative thali platter with spiced curry, steamed rice, papad & roasted roti.', '/images/thali-card.jpg', 1, 2),
  (3, 'photo', 'Aromatic Clay-Pot Handi', 'मातीच्या हंडीतील बिर्याणी', 'Breads & Handi', 'Fragrant layered rice slow-cooked with crispy fried onions, mint & whole spices.', '/images/biryani-handi.jpg', 1, 3),
  (4, 'photo', 'Brass Kadhai Masala Gravy', 'मसालेदार कढई ग्रेव्ही', 'Thalis & Curries', 'Rich village-style roasted masala curry finished with coriander and cream.', '/images/curry-spread.jpg', 1, 4),
  (5, 'photo', 'Warm Family Dining Ambience', 'फॅमिली डायनिंग हॉल', 'Dining Hall', 'Representative warm wood & pendant-lit dining seating ideal for family evenings.', '/images/family-dining.jpg', 1, 5),
  (6, 'photo', 'Complete Festive Thali', 'संपूर्ण फॅमिली थाळी', 'Thalis & Curries', 'Dal, spiced sabzi, butter naan, roasted papad & fresh homestyle sides.', '/images/thali-overhead.jpg', 0, 6),
  (7, 'photo', 'Butter Garlic Naan & Starters', 'बटर गार्लिक नान व स्टार्टर्स', 'Breads & Handi', 'Freshly baked garlic naan paired with rich gravy and crispy dry starters.', '/images/naan-platter.jpg', 0, 7);
