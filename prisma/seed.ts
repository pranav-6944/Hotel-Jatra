import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/crypto";

const prisma = new PrismaClient();

async function main() {
  await prisma.restaurantSettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });

  const categories = [
    { slug: "thalis", name: "Signature Thalis", marathiName: "स्पेशल थाळी", sortOrder: 1 },
    { slug: "starters", name: "Starters", marathiName: "स्टार्टर्स", sortOrder: 2 },
    { slug: "nonveg", name: "Non-Veg Curries", marathiName: "नॉन-व्हेज", sortOrder: 3 },
    { slug: "veg", name: "Veg Specials", marathiName: "व्हेज स्पेशल", sortOrder: 4 },
    { slug: "breads", name: "Breads & Rice", marathiName: "भाकरी / रोटी / राईस", sortOrder: 5 },
    { slug: "drinks", name: "Drinks & Desserts", marathiName: "पेये व गोड", sortOrder: 6 },
  ];

  const catMap = new Map<string, number>();
  for (const cat of categories) {
    const row = await prisma.menuCategory.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, marathiName: cat.marathiName, sortOrder: cat.sortOrder },
      create: cat,
    });
    catMap.set(cat.slug, row.id);
  }

  const dishes = [
    {
      slug: "special-mutton-thali",
      category: "thalis",
      name: "Special Gavran Mutton Thali",
      marathiName: "स्पेशल गावरान मटण थाळी",
      description: "Slow-cooked mutton rassa, dry mutton sukka, jowar/bajri bhakri, Indrayani rice, solkadhi, onion-lemon & green thecha.",
      priceInr: 420,
      dietType: "nonveg",
      spiceLevel: 3,
      isSignature: true,
    },
    {
      slug: "special-chicken-thali",
      category: "thalis",
      name: "Special Chicken Thali",
      marathiName: "स्पेशल चिकन थाळी",
      description: "House-roasted kala masala chicken curry, chicken sukka, 2 fresh bhakri or chapati, aromatic rice & chilled solkadhi.",
      priceInr: 310,
      dietType: "nonveg",
      spiceLevel: 3,
      isSignature: true,
    },
    {
      slug: "jatra-veg-thali",
      category: "thalis",
      name: "Jatra Family Veg Thali",
      marathiName: "जत्रा फॅमिली व्हेज थाळी",
      description: "Seasonal sabzi, paneer masala, yellow pithla or dal tadka, bhakri/chapati, jeera rice, papad, koshimbir & sweet.",
      priceInr: 230,
      dietType: "veg",
      spiceLevel: 2,
      isSignature: true,
    },
    {
      slug: "egg-thali",
      category: "thalis",
      name: "Desi Egg Curry Thali",
      marathiName: "अंडा करी थाळी",
      description: "Two boiled eggs simmered in roasted onion-coconut masala with spicy rassa, bhakri, rice & papad.",
      priceInr: 210,
      dietType: "nonveg",
      spiceLevel: 2,
      isSignature: false,
    },
    {
      slug: "gavran-chicken-fry",
      category: "starters",
      name: "Gavran Chicken Dry Fry",
      marathiName: "गावरान चिकन फ्राय",
      description: "Crisp pan-tossed chicken coated in freshly ground black pepper, garlic, curry leaves & roasted village spices.",
      priceInr: 260,
      dietType: "nonveg",
      spiceLevel: 3,
      isSignature: true,
    },
    {
      slug: "mutton-ukad",
      category: "starters",
      name: "Traditional Mutton Ukad / Alni",
      marathiName: "मटण उकड / आळणी",
      description: "Comforting golden turmeric-garlic broth served hot with tender mutton pieces.",
      priceInr: 290,
      dietType: "nonveg",
      spiceLevel: 1,
      isSignature: false,
    },
    {
      slug: "paneer-angara",
      category: "starters",
      name: "Crispy Paneer Angara",
      marathiName: "पनीर अंगारा",
      description: "Smoky marinated cottage cheese tossed with bell peppers, roasted cumin & house spice glaze.",
      priceInr: 240,
      dietType: "veg",
      spiceLevel: 2,
      isSignature: false,
    },
    {
      slug: "masala-papad",
      category: "starters",
      name: "Roasted Masala Papad",
      marathiName: "मसाला पापड",
      description: "Crisp urad papad topped with finely diced onion, tomato, fresh coriander, chaat spice & lime.",
      priceInr: 70,
      dietType: "veg",
      spiceLevel: 1,
      isSignature: false,
    },
    {
      slug: "mutton-handi",
      category: "nonveg",
      name: "Jatra Mutton Handi (Family)",
      marathiName: "मटण हंडी",
      description: "Rich Ahilyanagar-style mutton simmered in slow-roasted coconut, sesame & kala masala — serves 3–4.",
      priceInr: 720,
      dietType: "nonveg",
      spiceLevel: 3,
      isSignature: true,
    },
    {
      slug: "chicken-handi",
      category: "nonveg",
      name: "Special Chicken Handi (Family)",
      marathiName: "चिकन हंडी",
      description: "Thick aromatic village masala gravy prepared fresh to order for family tables.",
      priceInr: 560,
      dietType: "nonveg",
      spiceLevel: 3,
      isSignature: false,
    },
    {
      slug: "kala-masala-chicken",
      category: "nonveg",
      name: "Kala Masala Chicken",
      marathiName: "काळा मसाला चिकन",
      description: "Signature dark-roasted spice curry with caramelized onion, best paired with hot jowar bhakri.",
      priceInr: 270,
      dietType: "nonveg",
      spiceLevel: 3,
      isSignature: false,
    },
    {
      slug: "pithla-bhakri",
      category: "veg",
      name: "Pithla Bhakri & Thecha",
      marathiName: "पिठलं भाकरी व ठेचा",
      description: "Velvety besan pithla tempered with mustard, garlic & hing beside fresh bhakri and green chili thecha.",
      priceInr: 160,
      dietType: "veg",
      spiceLevel: 2,
      isSignature: true,
    },
    {
      slug: "paneer-butter-masala",
      category: "veg",
      name: "Paneer Butter Masala",
      marathiName: "पनीर बटर मसाला",
      description: "Soft paneer cubes in a mildly sweet creamy tomato-cashew gravy — loved by kids & families.",
      priceInr: 250,
      dietType: "veg",
      spiceLevel: 1,
      isSignature: false,
    },
    {
      slug: "shev-bhaji",
      category: "veg",
      name: "Khandeshi Shev Bhaji",
      marathiName: "शेव भाजी",
      description: "Hearty spiced Maharashtrian rassa topped with crunchy thick sev and fresh coriander.",
      priceInr: 180,
      dietType: "veg",
      spiceLevel: 3,
      isSignature: false,
    },
    {
      slug: "dal-tadka",
      category: "veg",
      name: "Ghee Dal Tadka",
      marathiName: "दाल तडका",
      description: "Yellow lentils finished with sizzling desi ghee, roasted garlic, cumin seeds & red chili.",
      priceInr: 160,
      dietType: "veg",
      spiceLevel: 1,
      isSignature: false,
    },
    {
      slug: "jowar-bhakri",
      category: "breads",
      name: "Jowar / Bajri Bhakri (Fresh)",
      marathiName: "ज्वारी / बाजरी भाकरी",
      description: "Hand-patted millet flatbread cooked fresh on an iron tawa; served plain or brushed with ghee.",
      priceInr: 35,
      dietType: "veg",
      spiceLevel: 0,
      isSignature: false,
    },
    {
      slug: "butter-garlic-naan",
      category: "breads",
      name: "Butter Garlic Naan / Roti",
      marathiName: "बटर गार्लिक नान",
      description: "Char-blistered flatbread brushed with melted butter, minced garlic & cilantro.",
      priceInr: 60,
      dietType: "veg",
      spiceLevel: 0,
      isSignature: false,
    },
    {
      slug: "indrayani-rice",
      category: "breads",
      name: "Indrayani / Jeera Rice",
      marathiName: "इंद्रायणी / जिरा राईस",
      description: "Fragrant Maharashtra Indrayani rice steamed soft or lightly tossed with roasted cumin.",
      priceInr: 130,
      dietType: "veg",
      spiceLevel: 0,
      isSignature: false,
    },
    {
      slug: "solkadhi",
      category: "drinks",
      name: "Konkani Solkadhi",
      marathiName: "सोलकढी",
      description: "Chilled kokum & fresh coconut milk digestive with subtle garlic and green chili.",
      priceInr: 65,
      dietType: "veg",
      spiceLevel: 1,
      isSignature: true,
    },
    {
      slug: "masala-taak",
      category: "drinks",
      name: "Village Masala Taak",
      marathiName: "मसाला ताक",
      description: "Cool churned buttermilk spiced with roasted cumin, mint, black salt & curry leaf.",
      priceInr: 45,
      dietType: "veg",
      spiceLevel: 0,
      isSignature: false,
    },
    {
      slug: "gulab-jamun",
      category: "drinks",
      name: "Warm Gulab Jamun (2 pcs)",
      marathiName: "गुलाब जामून",
      description: "Soft milk-solid dumplings steeped in cardamom-saffron syrup, served warm.",
      priceInr: 80,
      dietType: "veg",
      spiceLevel: 0,
      isSignature: false,
    },
  ];

  for (let i = 0; i < dishes.length; i++) {
    const d = dishes[i];
    const categoryId = catMap.get(d.category);
    if (!categoryId) continue;
    await prisma.menuItem.upsert({
      where: { slug: d.slug },
      update: {},
      create: {
        slug: d.slug,
        categoryId,
        name: d.name,
        marathiName: d.marathiName,
        description: d.description,
        priceInr: d.priceInr,
        dietType: d.dietType,
        spiceLevel: d.spiceLevel,
        isSignature: d.isSignature,
        isAvailable: true,
        sortOrder: i + 1,
      },
    });
  }

  const tables = [
    { code: "FH-1", label: "Family Table 1", zone: "Family Hall", capacity: 4, gridRow: 1, gridCol: 1 },
    { code: "FH-2", label: "Family Table 2", zone: "Family Hall", capacity: 4, gridRow: 1, gridCol: 2 },
    { code: "FH-3", label: "Family Table 3", zone: "Family Hall", capacity: 6, gridRow: 1, gridCol: 3 },
    { code: "FH-4", label: "Family Table 4", zone: "Family Hall", capacity: 6, gridRow: 2, gridCol: 1 },
    { code: "FH-5", label: "Family Booth 5", zone: "Family Hall", capacity: 8, gridRow: 2, gridCol: 2 },
    { code: "AC-1", label: "AC Table 1", zone: "AC Section", capacity: 4, gridRow: 1, gridCol: 1 },
    { code: "AC-2", label: "AC Table 2", zone: "AC Section", capacity: 4, gridRow: 1, gridCol: 2 },
    { code: "AC-3", label: "AC Family 3", zone: "AC Section", capacity: 6, gridRow: 1, gridCol: 3 },
    { code: "GD-1", label: "Garden Table 1", zone: "Garden Area", capacity: 4, gridRow: 1, gridCol: 1 },
    { code: "GD-2", label: "Garden Table 2", zone: "Garden Area", capacity: 6, gridRow: 1, gridCol: 2 },
    { code: "GD-3", label: "Garden Table 3", zone: "Garden Area", capacity: 8, gridRow: 1, gridCol: 3 },
    { code: "CB-1", label: "Celebration Table", zone: "Celebration", capacity: 12, gridRow: 1, gridCol: 1 },
    { code: "CB-2", label: "Grand Party Hall", zone: "Celebration", capacity: 20, gridRow: 1, gridCol: 2 },
  ];

  for (const t of tables) {
    await prisma.diningTable.upsert({
      where: { code: t.code },
      update: {},
      create: t,
    });
  }

  const adminEmail = (process.env.ADMIN_SEED_EMAIL ?? "owner@hoteljatra.local").toLowerCase();
  const adminPassword = process.env.ADMIN_SEED_PASSWORD ?? "change-me-jatra-2026";
  await prisma.adminUser.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      name: "Hotel Jatra Owner",
      role: "OWNER",
      passwordHash: hashPassword(adminPassword),
    },
  });

  console.log(`Seed complete: ${categories.length} categories, ${dishes.length} dishes, ${tables.length} tables.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
