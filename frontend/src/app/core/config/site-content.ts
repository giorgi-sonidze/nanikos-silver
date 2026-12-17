/**
 * Editable brand content that the backend does not provide.
 *
 * ⚠️ The backend has no endpoint for contact details, social links or
 * marketing copy, so they live here. Every value marked `TODO` is a
 * placeholder and must be replaced with Naniko's Silver's real details
 * before launch. Leave a field `null` to hide it from the site.
 */

export interface SocialLink {
  id: 'instagram' | 'facebook' | 'tiktok';
  label: string;
  url: string;
  handle: string;
}

export interface ContactInfo {
  phone: string | null;
  phoneHref: string | null;
  email: string | null;
  city: string | null;
  address: string | null;
  hours: string | null;
}

export const CONTACT: ContactInfo = {
  phone: '+995 5XX XX XX XX', // TODO: real phone number
  phoneHref: null, // TODO: e.g. 'tel:+9955XXXXXXXX' — null keeps the number non-clickable
  email: null, // TODO: e.g. 'hello@domain.ge'
  city: 'თბილისი, საქართველო', // TODO: confirm
  address: null, // TODO: showroom address, if any
  hours: 'ორშაბათი – შაბათი, 11:00 – 19:00', // TODO: confirm
};

export const SOCIAL_LINKS: SocialLink[] = [
  // TODO: replace URLs/handles with the brand's real profiles.
  { id: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/', handle: "@naniko's.silver" },
  { id: 'facebook', label: 'Facebook', url: 'https://www.facebook.com/', handle: "Naniko's Silver" },
];

/** Where the "contact to order" button on a product page sends people first. */
export const PRIMARY_ORDER_CHANNEL: SocialLink['id'] = 'instagram';

/**
 * Editorial photography. Temporary stock images (Unsplash) — replace with the
 * brand's own photos by changing the URLs or pointing them at /public files.
 */
const unsplash = (id: string, width = 1400) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=80`;

export const IMAGES = {
  hero: unsplash('1596944924616-7b38e7cfac36', 1600),
  heroDetail: unsplash('1611085583191-a3b181a88401', 900),
  intro: unsplash('1611085583191-a3b181a88401', 1200),
  story: unsplash('1600721391776-b5cd0e0048f9', 1400),
  storyDetail: unsplash('1588444650733-d0767b753fc8', 800),
  aboutHero: unsplash('1506630448388-4e683c67ddb0', 1800),
  aboutCraft: unsplash('1515562141207-7a88fb7ce338', 1200),
  aboutWoman: unsplash('1611085583191-a3b181a88401', 1200),
  contact: unsplash('1629224316810-9d8805b95e76', 1200),
  fallbackProduct: unsplash('1588444837495-c6cfeb53f32d', 900),
  instagram: [
    unsplash('1596944924616-7b38e7cfac36', 600),
    unsplash('1603561591411-07134e71a2a9', 600),
    unsplash('1600721391776-b5cd0e0048f9', 600),
    unsplash('1588444837495-c6cfeb53f32d', 600),
    unsplash('1629224316810-9d8805b95e76', 600),
    unsplash('1611085583191-a3b181a88401', 600),
  ],
} as const;

/**
 * Category cover images, matched by keywords in the category name
 * (categories themselves come from the backend).
 */
const CATEGORY_IMAGE_RULES: { keywords: string[]; image: string }[] = [
  { keywords: ['ბეჭ', 'ring'], image: unsplash('1603561591411-07134e71a2a9', 900) },
  { keywords: ['საყურ', 'earring'], image: unsplash('1588444650733-d0767b753fc8', 900) },
  { keywords: ['ყელსაბამ', 'კულონ', 'necklace', 'pendant'], image: unsplash('1588444837495-c6cfeb53f32d', 900) },
  { keywords: ['სამაჯურ', 'bracelet'], image: unsplash('1573408301185-9146fe634ad0', 900) },
];

const CATEGORY_FALLBACKS = [
  unsplash('1605100804763-247f67b3557e', 900),
  unsplash('1629224316810-9d8805b95e76', 900),
  unsplash('1506630448388-4e683c67ddb0', 900),
  unsplash('1515562141207-7a88fb7ce338', 900),
];

export function categoryImage(name: string, index: number): string {
  const lower = name.toLowerCase();
  const match = CATEGORY_IMAGE_RULES.find((rule) => rule.keywords.some((k) => lower.includes(k)));
  return match?.image ?? CATEGORY_FALLBACKS[index % CATEGORY_FALLBACKS.length];
}
