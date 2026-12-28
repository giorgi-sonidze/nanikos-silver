/**
 * MOCK DATA — used only when `environment.useMocks === true`
 * (`npm run start:mock`). Shapes mirror the real backend responses.
 * Never imported by the real API services.
 */
import { LookupItem } from '../models/lookup.model';
import { ProductDto } from '../models/product.model';

const img = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=900&q=80`;

export const MOCK_JEWELRY_TYPES: LookupItem[] = [
  { id: 1, name: 'ბეჭდები', created_at: '2026-01-10T10:00:00.000Z' },
  { id: 2, name: 'საყურეები', created_at: '2026-01-10T10:00:00.000Z' },
  { id: 3, name: 'ყელსაბამები', created_at: '2026-01-10T10:00:00.000Z' },
  { id: 4, name: 'სამაჯურები', created_at: '2026-01-10T10:00:00.000Z' },
];

export const MOCK_METAL_TYPES: LookupItem[] = [
  { id: 1, name: 'ვერცხლი', created_at: '2026-01-10T10:00:00.000Z' },
  { id: 2, name: 'მოოქროვილი ვერცხლი', created_at: '2026-01-10T10:00:00.000Z' },
];

export const MOCK_PURITY_TYPES: LookupItem[] = [
  { id: 1, name: '925', created_at: '2026-01-10T10:00:00.000Z' },
  { id: 2, name: '875', created_at: '2026-01-10T10:00:00.000Z' },
];

export const MOCK_GENDER_TYPES: LookupItem[] = [
  { id: 1, name: 'ქალი' },
  { id: 2, name: 'მამაკაცი' },
  { id: 3, name: 'უნისექსი' },
];

type Seed = [name: string, type: number, price: number, image: string, featured: boolean, desc: string];

const SEEDS: Seed[] = [
  ['ბეჭედი „ვარდისფერი ცვარი“', 1, 145, '1603561591411-07134e71a2a9', true, 'დახვეწილი ვერცხლის ბეჭედი ვარდისფერი ქვით, ყოველდღიური და საღამოს იერისთვის.'],
  ['საყურეები „ციმციმი“', 2, 89, '1588444650733-d0767b753fc8', true, 'მინიმალისტური საყურეები, რომლებიც ნაზად ირეკლავს სინათლეს.'],
  ['ყელსაბამი „გული“', 3, 120, '1588444837495-c6cfeb53f32d', true, 'თხელი ვერცხლის ჯაჭვი გულის ფორმის კულონით.'],
  ['სამაჯური „ნაკადი“', 4, 165, '1573408301185-9146fe634ad0', true, 'ელეგანტური სამაჯური ბრჭყვიალა დეტალებით.'],
  ['ბეჭედი „ღამის ვარსკვლავი“', 1, 135, '1605100804763-247f67b3557e', false, 'კლასიკური ფორმის ბეჭედი ცენტრალური ქვით.'],
  ['საყურეები „ვარდის წვეთი“', 2, 110, '1629224316810-9d8805b95e76', false, 'ჩამოკიდებული საყურეები ვარდისფერი წვეთისებრი ქვებით.'],
  ['ყელსაბამი „მარგალიტი“', 3, 190, '1515562141207-7a88fb7ce338', true, 'მარგალიტის ყელსაბამი ვერცხლის საკეტით.'],
  ['კულონების ნაკრები „ჰარმონია“', 3, 155, '1506630448388-4e683c67ddb0', false, 'ერთმანეთთან შეხამებული კულონები ფენოვანი იერისთვის.'],
  ['ყელსაბამი „სინაზე“', 3, 98, '1611085583191-a3b181a88401', false, 'ნაზი ჯაჭვი პატარა ქვით — ყოველდღიური აქსესუარი.'],
  ['საყურეები „ზღვის გული“', 2, 79, '1630019852942-f89202989a59', false, 'გულის ფორმის საყურეები ლურჯი ქვით.'],
];

export function buildMockProducts(): ProductDto[] {
  const now = Date.now();
  return SEEDS.map(([name, type, price, image, featured, description], i) => ({
    id: i + 1,
    name,
    jewelery_type_id: type,
    jewelery_type_name: MOCK_JEWELRY_TYPES.find((t) => t.id === type)?.name ?? null,
    price: price.toFixed(2),
    is_on_sale: 0,
    discount_percent: null,
    sale_price: null,
    final_price: price.toFixed(2),
    final_discount_percent: null,
    description,
    image_url: img(image),
    metal_type_id: 1,
    metal_type_name: 'ვერცხლი',
    purity_id: 1,
    purity_name: '925',
    gender_id: 1,
    gender_name: 'ქალი',
    is_featured: featured ? 1 : 0,
    stock_quantity: (i % 3) + 1,
    created_at: new Date(now - i * 86_400_000 * 3).toISOString(),
  }));
}
