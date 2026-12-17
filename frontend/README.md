# Naniko's Silver — Frontend

Angular 21 (standalone components, signals, zoneless, strict TypeScript, SCSS) for the public Georgian-language storefront and the admin panel. It talks to the Express/MySQL API in `../backend`. The backend is read-only from this project: nothing in it was changed.

## Run

```bash
cd frontend
npm install

npm start            # dev server → http://localhost:4200, uses the real API at http://localhost:3000/api
npm run start:mock   # dev server with the in-memory mock API (no backend/MySQL needed)
npm run build        # production build → dist/frontend/browser
```

- **API URL:** `src/environments/environment*.ts` (`apiBaseUrl`, `mediaBaseUrl`). Set the production values before you deploy.
- **CORS:** the backend allows only `CLIENT_URL`, which defaults to `http://localhost:4200`. That's why `npm start` uses port 4200.
- **Admin:** open `/admin` (there's also a link in the footer). In mock mode, any email and password will log you in.

## Backend audit (summary)

| Endpoint | Auth | Used by |
|---|---|---|
| `POST /api/auth/login` `{email,password}` → `{token, admin:{id,email}}` | – | Login |
| `GET /api/lookups/all` → `{jewelry_types, metal_types, purity_types, gender_types}` | – | Catalog filters, product form, home categories |
| `GET /api/lookups/jewelry-types` | – | Categories admin, dashboard |
| `POST/PUT /api/lookups/jewelry-types[/:id]` `{name}` | Bearer | Categories admin |
| `DELETE /api/lookups/jewelry-types/:id` (409 if products use it) | Bearer | Categories admin |
| `GET /api/products?jeweleryTypeId&metalTypeId&purityId&genderId&featuredOnly` | – | Home, catalog, related products, admin |
| `GET /api/products/:id` | – | Product page, edit form |
| `POST/PUT /api/products[/:id]`: multipart, file field `image` (JPG/PNG/WEBP, ≤ 5 MB) | Bearer | Product form, featured toggle |
| `DELETE /api/products/:id` | Bearer | Product list |

- **Categories:** the backend's "categories" are the `jewelery_type` table. `categories.routes.js` and `categories.controller.js` are empty and not mounted.
- **Auth:** a stateless JWT (default lifetime 7 days) sent as `Authorization: Bearer …`. There's no refresh or logout endpoint. The frontend stores the session in `localStorage`, reads `exp` to expire it, and on any 401 sends the admin back to `/admin/login`.
- **Products:** `price` arrives as a string (MySQL DECIMAL) and `is_featured` as 0/1. `ProductsService` normalises both. `image_url` is a path such as `/uploads/…`, which gets `mediaBaseUrl` prepended.

## Needs backend support (not faked in the UI)

1. **Availability / stock:** there's no column or field for it. The product page shows "ask us about stock", and the admin form explains why the field is missing.
2. **Multiple images per product:** only a single `image_url` is stored. The gallery UI already accepts several images.
3. **Removing a product photo without uploading a new one:** not possible through the API.
4. **Search, sorting and pagination:** not in the API, so they run on the client over the full product list.
5. **Contact details and social links:** there's no endpoint. They live in `src/app/core/config/site-content.ts`, and every placeholder there is marked `TODO`.
6. **Admin accounts:** there's no seed or registration endpoint. An admin row (bcrypt hash) has to be inserted into `admins` by hand.
7. **Configuration:** `.env.example` is empty and there's no SQL schema in the repo. The backend needs `DB_*`, `JWT_SECRET`, and optionally `PORT`, `CLIENT_URL` and `JWT_EXPIRES_IN`.
8. **Possible data loss on update:** in `updateProduct`, the old image file is deleted *before* the DB update runs. If that update fails, the product points at a file that no longer exists.

## Structure

```
src/
  environments/          real / dev / mock API configuration
  styles/                design tokens, mixins, shared admin primitives
  app/
    core/
      config/            api.config.ts (all endpoints), site-content.ts (editable brand content + images)
      models/            DTOs that mirror the backend responses
      services/          products, categories, lookups, auth, toast, confirm, title
      interceptors/      auth.interceptor.ts (Bearer + 401 handling)
      guards/            authGuard, guestGuard
      mocks/             MOCK ONLY: in-memory backend, used only by `start:mock`
    shared/              logo, icons, product card, skeleton, empty state, dialogs, price pipe
    layout/              public layout (header, footer), admin layout
    features/            home, catalog, product-detail, about, contact, not-found, admin/*
```

## Images

Editorial photos are temporary Unsplash images, all set in `IMAGES` in `site-content.ts`. To swap in the brand's own photos, put files in `public/images/` and change the URLs there. The About page text is placeholder copy written in the brand's voice. It contains no invented facts.
