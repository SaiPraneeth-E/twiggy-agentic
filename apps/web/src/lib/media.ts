/**
 * Central Twiggy Genie Media Asset Manifest
 * Bespoke editorial Indian food campaign photographs stored locally in /public/images
 * so they load instantaneously with zero broken external hotlinks or watermarks.
 */

export const MEDIA = {
  heroKitchen: "/images/hero-kitchen.jpg",
  heroBiryani: "/images/hero-biryani.jpg",
  dosa: "/images/dish-dosa.jpg",
  paneer: "/images/dish-paneer.jpg",
  butterChicken: "/images/dish-butter-chicken.jpg",
  chaat: "/images/dish-chaat.jpg",
  dessert: "/images/dish-dessert.jpg",
  thali: "/images/dish-thali.jpg",
  chinese: "/images/dish-chinese.jpg",
  ingRice: "/images/ing-rice.jpg",
  ingHerbs: "/images/ing-herbs.jpg",
  ingPaneer: "/images/ing-paneer.jpg",
} as const;

export const COLLAGE_DISHES = [
  {
    id: "biryani",
    title: "Hyderabadi Biryani",
    cuisine: "Biryani",
    city: "Hyderabad",
    prompt: "Show me highly rated biryani",
    image: MEDIA.heroBiryani,
    span: "md:col-span-2 md:row-span-2",
    aspect: "aspect-[4/3] md:aspect-auto md:h-full",
  },
  {
    id: "paneer",
    title: "Charred Paneer Tikka",
    cuisine: "North Indian",
    city: "Delhi",
    prompt: "Order something spicy vegetarian paneer under ₹350",
    image: MEDIA.paneer,
    span: "md:col-span-1",
    aspect: "aspect-[4/5]",
  },
  {
    id: "dosa",
    title: "Golden Masala Dosa",
    cuisine: "South Indian",
    city: "Bengaluru",
    prompt: "I want crispy South Indian dosa delivered in 30 minutes",
    image: MEDIA.dosa,
    span: "md:col-span-1",
    aspect: "aspect-[4/5]",
  },
  {
    id: "butter-chicken",
    title: "Butter Chicken & Naan",
    cuisine: "North Indian",
    city: "Delhi",
    prompt: "Show me top-rated North Indian curry",
    image: MEDIA.butterChicken,
    span: "md:col-span-1",
    aspect: "aspect-[4/3]",
  },
  {
    id: "chaat",
    title: "Street-Style Chaat",
    cuisine: "Street Food",
    city: "Mumbai",
    prompt: "Find tangy street food chaat under ₹250",
    image: MEDIA.chaat,
    span: "md:col-span-1",
    aspect: "aspect-[4/3]",
  },
  {
    id: "thali",
    title: "South Indian Leaf Meal",
    cuisine: "Healthy",
    city: "Chennai",
    prompt: "I want a light Jain-friendly South Indian lunch",
    image: MEDIA.thali,
    span: "md:col-span-1",
    aspect: "aspect-[4/3]",
  },
  {
    id: "dessert",
    title: "Saffron Gulab Jamun",
    cuisine: "Desserts",
    city: "Pune",
    prompt: "A dessert under ₹200 without tree nuts",
    image: MEDIA.dessert,
    span: "md:col-span-1",
    aspect: "aspect-[4/3]",
  },
] as const;

export const CITY_COLLECTIONS = [
  {
    city: "Bengaluru",
    tagline: "Filter coffee, crisp dosas & late-night spice",
    speciality: "South Indian • Healthy",
    image: MEDIA.dosa,
    accent: "#6D9D57",
  },
  {
    city: "Hyderabad",
    tagline: "Slow-cooked saffron dum biryani & bold mirchi",
    speciality: "Biryani • Seafood",
    image: MEDIA.heroBiryani,
    accent: "#F04B32",
  },
  {
    city: "Mumbai",
    tagline: "Tangy seaside chaat & late-night street flavours",
    speciality: "Street Food • Desserts",
    image: MEDIA.chaat,
    accent: "#FF9D38",
  },
  {
    city: "Delhi",
    tagline: "Smoky tandoors, charred paneer & rich makhani",
    speciality: "North Indian • Tandoor",
    image: MEDIA.butterChicken,
    accent: "#F04B32",
  },
  {
    city: "Pune",
    tagline: "Comfort thalis, wok bowls & warm saffron sweets",
    speciality: "Chinese • Desserts",
    image: MEDIA.chinese,
    accent: "#FFD66B",
  },
  {
    city: "Chennai",
    tagline: "Banana-leaf feasts, steaming idlis & coastal heat",
    speciality: "South Indian • Coastal",
    image: MEDIA.thali,
    accent: "#6D9D57",
  },
] as const;

/**
 * Resolves a real, appetizing local editorial photograph for any backend dish or restaurant.
 */
export function getFoodImage(name = "", cuisine = ""): string {
  const hay = `${name} ${cuisine}`.toLowerCase();
  if (/biryani|pulao|rice/.test(hay) && !/fried rice/.test(hay)) return MEDIA.heroBiryani;
  if (/noodle|hakka|fried rice|manchurian|chilli|chinese|momo|soup/.test(hay)) return MEDIA.chinese;
  if (/gulab|dessert|sweet|cake|halwa|kheer|brownie|payasam|laddu|ice cream/.test(hay)) return MEDIA.dessert;
  if (/chaat|pani puri|sev|pav|samosa|bhel|street|pakora/.test(hay)) return MEDIA.chaat;
  if (/dosa|uttapam|masala dosa/.test(hay)) return MEDIA.dosa;
  if (/idli|vada|upma|thali|healthy|salad|bowl|south indian|pongal|sambar/.test(hay)) return MEDIA.thali;
  if (/paneer|tikka|tandoor|kebab|skew/.test(hay)) return MEDIA.paneer;
  if (/chicken|butter|curry|masala|naan|dal|north indian|prawn|fish|seafood/.test(hay)) return MEDIA.butterChicken;
  return MEDIA.heroBiryani;
}

export const PROMPT_CARDS = [
  {
    label: "Something spicy under ₹300",
    prompt: "Order something spicy under ₹300 that arrives in 30 minutes, no peanuts, I'm vegetarian.",
    tag: "Fast & Fiery",
    image: MEDIA.paneer,
  },
  {
    label: "Jain-friendly dinner",
    prompt: "I want Jain food delivered in 30 minutes",
    tag: "100% Verified",
    image: MEDIA.thali,
  },
  {
    label: "No peanuts, please",
    prompt: "Find something delicious without peanuts",
    tag: "Allergy-Safe",
    image: MEDIA.dosa,
  },
  {
    label: "Hyderabadi biryani",
    prompt: "Show me highly rated biryani",
    tag: "Top Rated",
    image: MEDIA.heroBiryani,
  },
  {
    label: "Sweet cravings under ₹200",
    prompt: "A dessert under ₹200",
    tag: "Late Night",
    image: MEDIA.dessert,
  },
  {
    label: "Find my usual order",
    prompt: "Order my usual meal",
    tag: "Memory",
    image: MEDIA.chaat,
  },
] as const;
