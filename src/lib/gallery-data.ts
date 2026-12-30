export interface GalleryPhoto {
  id: string;
  src: string;
  title: string;
  marathi: string;
  category: "Thalis & Curries" | "Breads & Handi" | "Dining Hall";
  caption: string;
  featuredInCarousel: boolean;
}

export interface GalleryVideo {
  id: string;
  title: string;
  marathi: string;
  youtubeEmbedUrl?: string;
  mp4Url?: string;
  description: string;
}

/**
 * Editable Gallery Catalog.
 * To add real Hotel Jatra Google Maps / owner photos:
 *   1. Drop the photo file in `public/images/`
 *   2. Add an entry below (set `featuredInCarousel: true` to show on the home auto-scroll strip).
 * To add a real video/reel:
 *   Add `{ id, title, marathi, youtubeEmbedUrl: "https://www.youtube-nocookie.com/embed/VIDEO_ID", description }`.
 */
export const GALLERY_PHOTOS: GalleryPhoto[] = [
  {
    id: "copper-feast",
    src: "/images/hero-feast.jpg",
    title: "Copper Handi Family Feast",
    marathi: "तांब्याच्या हंडीतील अस्सल जेवण",
    category: "Thalis & Curries",
    caption: "Representative culinary spread — rich masala gravies served warm with fresh flatbread.",
    featuredInCarousel: true,
  },
  {
    id: "steel-thali",
    src: "/images/thali-card.jpg",
    title: "Traditional Maharashtrian Thali",
    marathi: "पारंपरिक थाळी",
    category: "Thalis & Curries",
    caption: "Representative thali platter with spiced curry, steamed rice, papad & roasted roti.",
    featuredInCarousel: true,
  },
  {
    id: "clay-pot-handi",
    src: "/images/biryani-handi.jpg",
    title: "Aromatic Clay-Pot Handi",
    marathi: "मातीच्या हंडीतील बिर्याणी",
    category: "Breads & Handi",
    caption: "Fragrant layered rice slow-cooked with crispy fried onions, mint & whole spices.",
    featuredInCarousel: true,
  },
  {
    id: "kadhai-curry",
    src: "/images/curry-spread.jpg",
    title: "Brass Kadhai Masala Gravy",
    marathi: "मसालेदार कढई ग्रेव्ही",
    category: "Thalis & Curries",
    caption: "Rich village-style roasted masala curry finished with coriander and cream.",
    featuredInCarousel: true,
  },
  {
    id: "dining-hall",
    src: "/images/family-dining.jpg",
    title: "Warm Family Dining Ambience",
    marathi: "फॅमिली डायनिंग हॉल",
    category: "Dining Hall",
    caption: "Representative warm wood & pendant-lit dining seating ideal for family evenings.",
    featuredInCarousel: true,
  },
  {
    id: "full-thali-overhead",
    src: "/images/thali-overhead.jpg",
    title: "Complete Festive Thali",
    marathi: "संपूर्ण फॅमिली थाळी",
    category: "Thalis & Curries",
    caption: "Dal, spiced sabzi, butter naan, roasted papad, salad & sweet gulab jamun.",
    featuredInCarousel: false,
  },
  {
    id: "naan-basket",
    src: "/images/naan-platter.jpg",
    title: "Butter Garlic Naan & Starters",
    marathi: "बटर गार्लिक नान व स्टार्टर्स",
    category: "Breads & Handi",
    caption: "Freshly baked garlic naan paired with rich gravy and crispy dry starters.",
    featuredInCarousel: false,
  },
];

// Add owner YouTube/MP4 clips here anytime — rendered automatically on /gallery
export const GALLERY_VIDEOS: GalleryVideo[] = [];
