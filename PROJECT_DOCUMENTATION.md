# Naniko's Silver: Project Documentation

**Audit date:** 18 December 2026 · **Audited commit:** `c02f4ea` (branch `main`)

### How this was verified

| Method | Scope |
|---|---|
| Source reading | All backend source; all frontend TypeScript and HTML; design tokens, breakpoints and responsive rules in the SCSS |
| Type check | The frontend passes Angular's strict compiler (`ngc --noEmit`) with no errors |
| API tests | A temporary copy of the backend was run **with a stubbed database**. Results from it are marked **[tested]** |
| Not done | No connection to the real MySQL database, no browser session, no dependency vulnerability scan |

Anything that could not be confirmed is marked **Unverified**.

---

## Executive Summary

**What it is.** A Georgian-language online catalogue for a silver jewellery brand, with an admin panel for managing products and categories. It is **not an online shop**: there is no cart, checkout, payment, customer account or order record. Visitors browse, then contact the brand on Instagram or Facebook to order.

**Strongest features**
- The catalogue combines four filters with search, sorting and shareable URLs.
- Product and category management works end to end, from admin form to API to database query, including photo upload.
- Loading, empty and error states are handled consistently, and layouts adapt from phone to desktop.
- Frontend and backend match: every endpoint the interface calls exists, and no working-looking button is fake.

**Main limitations**
- **The ordering path is not usable yet.** The phone number is a placeholder, and the social links open the Instagram and Facebook home pages rather than the brand's profiles.
- **A production build would not work once deployed**, because it still points to `localhost:3000`.
- The repository has no database schema, no way to create an admin and no environment template, so it cannot be set up from the code alone.
- There are no automated tests, and login has no limit on password guessing.

**Level of implementation.** The catalogue and admin features are essentially complete. Launch content, deployment configuration and hardening are not. See [section 17](#17-overall-project-assessment) for the recommended order of work.

---

## 1. Project Overview

| | |
|---|---|
| Product | Public jewellery catalogue and single-role admin panel |
| Interface language | Georgian only (`lang="ka"`); prices in Georgian lari (₾) |
| Frontend | Angular 21 single-page app in `frontend/` |
| Backend | Express 5 REST API in `backend/` |
| Database | MySQL, 5 tables referenced in code |
| Users | Anonymous visitors and administrators |
| Automated tests | None (Vitest is installed, but there are no spec files) |
| CI/CD, Docker, deployment config | None in the repository |

## 2. Project Purpose and Main Concept

The site presents the brand and its jewellery, then hands interested visitors to a personal conversation. The Contact page describes the process in three steps: choose a piece, message the brand, agree the details. The product page states explicitly that online payment is not available.

The backend calls categories "jewelry types" and stores them in a table spelled `jewelery_type`. **Category and jewelry type mean the same thing** throughout this document.

## 3. Technology Stack

| Layer | Technology | Use |
|---|---|---|
| Frontend | Angular `^21.2`, TypeScript `~5.9`, RxJS `~7.8` | Standalone components, signals, lazy-loaded routes |
| Styling | SCSS with CSS custom properties | Hand-written design system; no UI library |
| Backend | Node.js, Express `^5.3`, CommonJS | REST API |
| Database access | `mysql2` `^3.27` | Connection pool (limit 10), hand-written SQL, no ORM |
| Authentication | `jsonwebtoken` `^9`, `bcryptjs` `^3` | Token signing and password hash comparison |
| Uploads | `multer` `^2.5` | Files stored on local disk |
| HTTP protection | `helmet` `^9`, `cors` `^2.8` | Security headers and a single allowed origin |
| Configuration | `dotenv` | Environment variables |
| Development | `nodemon`, Angular CLI, Prettier | No linter is configured |

**External services:** Google Fonts and Unsplash, both loaded directly by the visitor's browser. Instagram and Facebook are plain links, not integrations. There is no email, SMS, push, analytics, payment, background job or scheduled task.

## 4. Project Architecture

```mermaid
flowchart LR
    V[Visitor] --> SPA
    A[Administrator] --> SPA
    subgraph Browser
        SPA[Angular app]
        LS[(localStorage<br/>admin session)]
        SPA <--> LS
    end
    SPA -->|JSON or multipart<br/>Bearer token on admin calls| API[Express API<br/>port 3000]
    SPA -->|product photos| UP[/uploads static files/]
    SPA -->|decorative photos, fonts| EXT[Unsplash, Google Fonts]
    API --> DB[(MySQL)]
    API -->|multer| UP
```

**How it works together.** The browser downloads the Angular app, which draws every page itself. It requests data from the API as JSON. The API runs SQL queries and returns rows. Uploaded photos are saved in `backend/uploads` and served from `/uploads`; the database stores only the path.

**Key architectural decisions**

| Decision | Consequence |
|---|---|
| Client-side rendering only | Simple hosting, but weak link previews and search indexing |
| Stateless tokens | No session storage, but a token cannot be revoked before it expires |
| Controllers query the database directly | Little code to follow; no service or repository layer |
| Category, metal, purity and gender filter on the server; search, sort and paging run in the browser | Fine for a small catalogue; every matching product is downloaded each time |
| Photos on local disk | No cloud dependency, but needs persistent storage and backups |
| Contact details and brand text in source code | Any change needs a developer and a rebuild |
| In-memory mock API (`npm run start:mock`) | The interface can be demonstrated without a backend |

## 5. Frontend Structure

```
frontend/src/
├── environments/      API addresses for production, development and mock mode
├── styles/            design tokens, breakpoints, shared admin styles
└── app/
    ├── core/          API config, site content, models, services, guards, interceptor, mocks
    ├── shared/        reusable components and the price formatter
    ├── layout/        public header/footer, admin sidebar layout
    └── features/      one folder per page
```

### Routes

| Path | Page | Access |
|---|---|---|
| `/` | Home | Public |
| `/catalog` | Catalogue | Public |
| `/product/:id` | Product details | Public |
| `/about` | About | Public |
| `/contact` | Contact | Public |
| any other path | 404 page | Public |
| `/admin/login` | Login | Signed-out only |
| `/admin` | Dashboard | Admin |
| `/admin/products` | Product list | Admin |
| `/admin/products/new` | Add product | Admin |
| `/admin/products/:id/edit` | Edit product | Admin |
| `/admin/categories` | Categories | Admin |

Unknown paths under `/admin/` redirect to the dashboard.

### Core services

| Service | Responsibility |
|---|---|
| `ProductsService` | Product requests; converts price text to numbers and image paths to full URLs |
| `CategoriesService` | Category create, read, update, delete |
| `LookupsService` | Loads all filter options once per page load; cleared when a category changes |
| `AuthService` | Login, logout, session storage and expiry |
| `ToastService` / `ConfirmService` | Notifications and confirmation dialogs |

### Reusable components

Product card, product skeleton, section heading, empty/error state, contact buttons, confirmation dialog, toast notifications, icon set and logo.

### Responsive design and accessibility

- Mobile-first, with breakpoints at 480, 768, 1024, 1280 and 1536 px (the last is defined but unused in the rules reviewed).
- Below 1024 px, navigation becomes a drawer, the featured products become a swipeable row, and the admin product table becomes cards.
- Labels, live regions, keyboard Escape handling and reduced-motion support are present in the code.
- Visual results on real devices: **Unverified**.

## 6. Backend Structure

```
backend/
├── server.js                   starts the server
├── uploads/                    product photos (ignored by git)
└── src/
    ├── app.js                  middleware and route registration
    ├── config/db.js            MySQL pool
    ├── controllers/            auth, lookups, products (categories is empty)
    ├── middleware/             auth, upload, error
    └── routes/                 auth, lookups, products (categories is empty)
```

**Request order:** security headers → CORS → body parsing → `/uploads` static files → routes → error handler.

### Validation rules enforced by the server

| Action | Rules |
|---|---|
| Login | Email and password required; email trimmed and lowercased |
| Create/rename category | Non-blank name; trimmed |
| Delete category | Returns 409 if the database reports that products still use it |
| Create product | Name, price and category required; price must be a number ≥ 0 |
| **Update product** | **None of the create checks apply** (see [section 16](#16-technical-issues-and-potential-risks)) |
| Photo | Declared type JPG, PNG or WEBP; 5 MB maximum; one file |

### Environment variables

`PORT`, `CLIENT_URL`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`, `JWT_EXPIRES_IN`. Values are deliberately omitted. `DB_NAME` and `JWT_SECRET` have no fallback in code, and the server does not check for them at startup.

## 7. Public Website – Complete Feature List

All features here are available to every visitor without an account.

| Feature | What it does and how it is used | Backend and data | Status |
|---|---|---|---|
| Home hero and brand sections | Introduces the brand, with links to the catalogue and About page | None; text and photos in code | Working, with stock photos |
| Featured collection | Shows products marked as featured, or the newest if none are marked. Maximum 8 | `GET /products` · `products` | Working; see note 1 |
| Category tiles | One tile per category with a product count; opens the filtered catalogue | `GET /lookups/all`, `GET /products` | Working |
| New arrivals | The 8 newest products | `GET /products` | Working |
| Instagram grid | Six photos linking to Instagram | None | **Placeholder**: static stock photos, not a feed |
| Contact strip | Phone, city, hours, link to Contact | None | **Placeholder data** |
| Category tabs | Filter the catalogue by category | `GET /products?jeweleryTypeId=` | Working |
| Filter drawer | Filter by metal, purity and gender, with removable chips | `GET /products` · lookup tables | Working |
| Search | Matches name, description, category and metal as the visitor types | Browser only | Working; see note 2 |
| Sorting | Newest, price up, price down, name | Browser only | Working |
| "Show more" | Reveals 12 more products at a time | Browser only | Working |
| Shareable filters | Filters, search and sort are kept in the page address | None | Working |
| Product page | Photo, price, description, specifications, breadcrumb | `GET /products/:id` | Working |
| Photo gallery | Thumbnails for several photos | Only one photo is stored | **Partial**: never appears |
| Related products | Up to 4 from the same category | `GET /products?jeweleryTypeId=` | Working |
| Order buttons | Open Instagram or Facebook; call button if a number is set | None | **Placeholder**: generic links; call button hidden |
| About page | Brand story and values | None | Working, but placeholder text |
| Contact page | Contact details, social links, how to order | None; there is no contact form | **Placeholder data** |
| 404 page | Links back to Home and the catalogue | None | Working |
| Loading, empty and error states | Skeletons, messages and retry buttons | – | Working |

**Note 1.** With 5, 6 or 7 featured products, only **4** appear. The code trims to full rows of four, so an administrator may think the feature is broken.

**Note 2.** If a visitor has searched and then uses the header's search icon or Catalogue link, the results reset but the old search text stays in the box.

## 8. Admin Panel – Complete Feature List

All features except login require a signed-in administrator. There is one role with full access.

| Feature | What it does and how it is used | Endpoint | Tables | Status |
|---|---|---|---|---|
| Login | Email and password form, show/hide password, returns to the requested page | `POST /auth/login` | `admins` | Working |
| Logout | Confirmation, then clears the session in the browser | None | – | Working; token stays valid until expiry |
| Dashboard | Counts of products, categories, featured and photo-less products; 5 newest; products per category; shortcuts | `GET /products`, `GET /lookups/jewelry-types` | `products`, `jewelery_type` | Working |
| Product list | Search by name, filter by category or featured | Same as above | Same | Working; no sorting or paging |
| Featured toggle | Star button on each product | `PUT /products/:id` | `products` | Working |
| Add product | Form with name, category, price, description, metal, purity, gender, featured and photo | `POST /products` | `products` | Working |
| Edit product | Same form, pre-filled | `GET` and `PUT /products/:id` | `products` | Working |
| Photo upload | Choose or drag a file, preview, type and size checks | Part of the product request | `products.image_url`, disk | Working; one photo, replace only |
| Delete product | Confirmation; also deletes the photo | `DELETE /products/:id` | `products`, disk | Working |
| Categories | Add, rename inline, delete; deletion blocked while products use the category | `/lookups/jewelry-types` | `jewelery_type` | Working |

**What administrators cannot change in the panel:** metals, purities, genders, contact details, social links, page text, decorative and category photos, administrator accounts and passwords.

## 9. API Documentation and Endpoint Inventory

Base address in development: `http://localhost:3000/api`. Errors handled by the application return `{ "message": "…" }`.

| Method | Path | Auth | Purpose | Used by the frontend |
|---|---|---|---|---|
| GET | `/health` | No | Server status; does not check the database | **No** (address defined, never called) |
| POST | `/auth/login` | No | Returns a token and the admin's id and email | Login |
| GET | `/lookups/all` | No | Categories, metals, purities, genders | Home, catalogue, product form |
| GET | `/lookups/jewelry-types` | No | Categories | Dashboard, product list, categories |
| POST | `/lookups/jewelry-types` | Yes | Create category | Categories |
| PUT | `/lookups/jewelry-types/:id` | Yes | Rename category | Categories |
| DELETE | `/lookups/jewelry-types/:id` | Yes | Delete category | Categories |
| GET | `/products` | No | List products, newest first | Home, catalogue, related, admin |
| GET | `/products/:id` | No | One product | Product page, edit form |
| POST | `/products` | Yes | Create product | Add product |
| PUT | `/products/:id` | Yes | Update supplied fields only | Edit product, featured toggle |
| DELETE | `/products/:id` | Yes | Delete product and photo | Product list |

Outside `/api`, `GET /uploads/<file>` serves product photos publicly.

**`GET /products` filters:** `jeweleryTypeId`, `metalTypeId`, `purityId`, `genderId`, `featuredOnly` (`true` or `1`). The frontend never sends `featuredOnly`; it filters featured products itself.

**Product fields for create and update** (`multipart/form-data`): `name`, `jewelery_type_id`, `price`, `description`, `metal_type_id`, `purity_id`, `gender_id`, `is_featured`, and the file field `image`. An empty optional field is stored as `NULL`.

**Status codes**

| Code | Meaning |
|---|---|
| 200 / 201 | Success / created |
| 400 | Missing or invalid input, or a rejected file |
| 401 | Wrong login, or a missing, invalid or expired token |
| 404 | Record not found. Unknown addresses return an HTML page, not JSON **[tested]** |
| 409 | Category still used by products |
| 500 | Server or database error |

## 10. Database Structure and Relationships

> **No schema, migration or seed file exists in the repository.** This section is reconstructed from the SQL in the controllers. Column types, constraints, indexes, defaults and any extra columns are **Unverified**.

```mermaid
erDiagram
    jewelery_type ||--o{ products : "jewelery_type_id"
    metal_type |o--o{ products : "metal_type_id"
    purity_type |o--o{ products : "purity_id"
    gender_type |o--o{ products : "gender_id"
    products {
        id id
        text name
        ref jewelery_type_id
        decimal price
        text description
        text image_url
        ref metal_type_id
        ref purity_id
        ref gender_id
        flag is_featured
        datetime created_at
    }
    jewelery_type {
        id id
        text name
        datetime created_at
    }
    metal_type {
        id id
        text name
        datetime created_at
    }
    purity_type {
        id id
        text name
        datetime created_at
    }
    gender_type {
        id id
        text name
    }
    admins {
        id id
        text email
        text password_hash
    }
```

| Table | Written by the application? |
|---|---|
| `products` | Yes |
| `jewelery_type` | Yes |
| `metal_type`, `purity_type`, `gender_type` | No; read only, must be filled directly in MySQL |
| `admins` | No; read only, rows must be inserted directly with a bcrypt hash |

**Relationships.** Each product has one category and optionally one metal, purity and gender. The application joins on these columns. Category deletion relies on a foreign key to block it, so if that key is missing the server would leave products without a category. Whether the key exists is **Unverified**.

## 11. Authentication and Authorization

```mermaid
sequenceDiagram
    participant A as Admin
    participant F as Frontend
    participant B as API
    participant D as MySQL
    A->>F: Email and password
    F->>B: POST /api/auth/login
    B->>D: Find admin by email
    B->>B: Compare bcrypt hash
    B-->>F: Signed token and admin details
    F->>F: Save session in localStorage
    F->>B: Admin request with Bearer token
    B->>B: Verify signature and expiry
    B-->>F: Result, or 401
```

- **Token:** contains the admin's id and email; lasts 7 days unless `JWT_EXPIRES_IN` says otherwise.
- **Server protection:** all six create, update and delete endpoints for products and categories require a valid token. This is the real security boundary.
- **Frontend protection:** route guards redirect signed-out users to login. They improve usability, not security.
- **Roles:** none. Every valid token has full access, and the server does not recheck that the admin still exists.
- **Not available:** registration, password change or reset, token refresh, server-side logout, two-factor login.

## 12. Complete User Journey

### Visitor

1. **Arrives at Home.** Sees the brand introduction, featured products, categories, new arrivals, brand story, Instagram grid and contact details.
2. **Enters the catalogue** from a button, the menu or a category tile. A category tile opens the catalogue already filtered.
3. **Narrows the choice** with tabs, filters, search and sorting. The result count updates, and the address can be shared.
4. **Opens a product** to see its photo, price, description, specifications and related pieces. Size is not shown; the page asks visitors to enquire.
5. **Tries to order** by pressing the Instagram or Facebook button. **At present this opens the platform's home page, not the brand's profile**, so the journey stops here.

### Administrator

1. **Opens `/admin`**, also linked in the site footer, and signs in.
2. **Sees the dashboard** with totals, recent products and shortcuts.
3. **Prepares categories**, since every product needs one.
4. **Adds products** with details and an optional photo. A confirmation message appears and the list opens.
5. **Maintains the catalogue:** edits details, replaces photos, stars featured pieces and deletes old ones. Changes appear when visitors next load the data.
6. **Signs out** after confirming.

## 13. Frontend-Backend Integration

| Topic | Implementation |
|---|---|
| Addresses | Defined once in `frontend/src/app/core/config/api.config.ts` |
| Token | Added automatically to API requests, except login |
| Data conversion | Prices arrive as text and featured as 0/1; both are converted in one place |
| Errors | The server's Georgian message is shown if present; otherwise a Georgian fallback |
| Photos | Server path is combined with the configured media address; a stock photo is used if none exists |
| CORS | One allowed address, `CLIENT_URL`, defaulting to `http://localhost:4200` |
| Mock mode | Reproduces the same addresses and responses in memory; resets on reload |

Tracing every frontend call to its route found **no call without a matching endpoint**.

## 14. Feature Implementation Status

| Area | Status |
|---|---|
| Catalogue, filters, search, sorting, product pages | ✅ Functional |
| Product, photo and category management | ✅ Functional |
| Admin login and route protection | ✅ Functional, with a session-expiry bug |
| Dashboard | ✅ Functional |
| Photo gallery | 🟡 Partial: interface ready, one photo stored |
| Filter options | 🟡 Partial: only categories can be managed |
| About page | 🟡 Placeholder text |
| Contact details, social and order links | 🔴 Placeholder |
| Instagram section | 🔴 Static placeholder |
| Stock management | ✅ Quantity per product, edited in the product form. Sending an order takes one piece; at zero the product leaves the public site |
| Cart, payment, orders, customer accounts | ⚪ Not implemented; ordering is by contact |

"Functional" means the full path was confirmed in code. Behaviour against the real database was not tested.

## 15. Missing Features and Incomplete Functionality

### Interface elements without their intended result
- Instagram and Facebook links throughout the site open generic home pages.
- The phone number is displayed as `+995 5XX XX XX XX` and cannot be pressed.
- The announcement bar promotes ordering by phone, which is not possible yet.

### Backend functionality not used by the frontend
- `GET /api/health` and the `featuredOnly` filter.

### Frontend functionality without backend support
- The multi-photo gallery.
- Search, sorting and paging, which run in the browser.
- Contact details, social links and page text.

### Empty or unused files
- `categories.controller.js` and `categories.routes.js` are empty; category features live in the `lookups` files.
- `backend/.env.example`, `backend/readme` and `backend/src/readme` are empty.

### Important missing features
1. Database schema and starter data
2. A way to create administrators and change passwords
3. Management of metals, purities and genders
4. Editable contact details and social links
5. Low-stock alerts
6. Multiple photos, and removing a photo without replacing it
7. Search-engine basics: per-product descriptions, social previews, sitemap
8. Automated tests

## 16. Technical Issues and Potential Risks

### High priority

| # | Issue | Effect | Location |
|---|---|---|---|
| H1 | Production settings use `http://localhost:3000` | A deployed site cannot load products or photos | `frontend/src/environments/environment.ts` |
| H2 | Placeholder contact and social details | Visitors cannot reach the brand to order | `frontend/src/app/core/config/site-content.ts` |
| H3 | No login rate limit: 50 rapid failed attempts were all processed **[tested]** | Passwords can be guessed by brute force | `backend/src/app.js`, `auth.routes.js` |
| H4 | No schema in the repository | The database cannot be recreated from the code | – |
| H5 | On update, the old photo is deleted **before** the database is changed. A failed update removed the old photo and the new one **[tested]** | Permanent loss of a product photo | `products.controller.js`, lines 209–249 |

### Medium priority

| # | Issue | Effect | Location |
|---|---|---|---|
| M1 | Session expiry is not noticed while a tab stays open. The expiry result is cached, and requests then go out without a token, which skips the redirect to login | Saving fails with "authorisation required" until the admin logs out or reloads | `auth.service.ts`, `auth.interceptor.ts` |
| M2 | Updates accept an empty name and a negative price **[tested]** | Invalid products if the API is called directly; the admin form prevents this | `products.controller.js`, `updateProduct` |
| M3 | An empty price on create is stored as 0 **[tested]** | Same as above | `products.controller.js`, `createProduct` |
| M4 | Internal error text is returned to the caller, including database messages **[tested]** | Reveals internal details | `backend/src/middleware/error.js` |
| M5 | File type is judged by the browser's declared type, and the original extension is kept. An `.html` file declared as PNG was stored and served as HTML **[tested]** | Requires an admin token; Helmet's content policy blocks inline scripts, reducing the risk | `backend/src/middleware/upload.js` |
| M6 | Token stored in `localStorage` and cannot be revoked | A stolen token works until it expires | `auth.service.ts` |
| M7 | No server-side paging | Pages slow down as the catalogue grows | `getAllProducts` |
| M8 | 564 files from a root `node_modules` folder are committed | Inflated repository; outdated or duplicate dependencies | Repository root; no root `.gitignore` |
| M9 | Photos exist only on the server's disk | Lost on hosts with temporary storage | `backend/uploads` |

### Low priority

| # | Issue |
|---|---|
| L1 | The "skip to content" link resolves to `/#main`, so from any inner page it leads to Home |
| L2 | Featured products are trimmed to 4 when 5–7 are marked |
| L3 | Old search text can remain in the search box after the results reset |
| L4 | The router is set to scroll to the top after navigation. Because filters change the address, using them probably jumps the page up (**Unverified** in a browser) |
| L5 | "Show more" progress resets on category, search or sort changes but not on metal, purity or gender changes |
| L6 | Non-numeric filter values in the API address are not checked and probably cause a 500 error (**Unverified**) |
| L7 | A login request without a body returns 500 instead of 400 **[tested]** |
| L8 | Dashboard and admin list photos have no fallback if the file is missing |
| L9 | Mock API code is included in the existing production build, although it is switched off |
| L10 | No compression, request logging or graceful shutdown is configured |

### Security measures already in place
- Values are passed to SQL as parameters, which protects against SQL injection.
- Passwords are compared with bcrypt hashes, and login errors do not reveal which field was wrong.
- Security headers, a single allowed origin, upload size limits and generated file names are used.
- The `.env` file is ignored by git and does not appear in the repository's history.

## 17. Overall Project Assessment

| Area | Assessment |
|---|---|
| Public catalogue | **Strong.** Complete, consistent and well structured |
| Admin panel | **Strong** for products and categories; limited beyond them |
| Frontend code | **Strong.** Strictly typed, modular, clear separation of concerns |
| Backend code | **Good.** Small and readable; update validation and error handling need work |
| Security | **Fair.** Sound basics; missing brute-force protection and token revocation |
| Testing | **Absent** |
| Setup and deployment | **Weak.** Not reproducible from the repository |
| Launch content | **Incomplete** |

The project is a well-built catalogue that is close to launch in functionality but not in readiness. Most of the remaining work is content, configuration and hardening rather than new features.

### Recommended order of work

1. **Make ordering possible:** real phone, Instagram, Facebook, address and hours (H2).
2. **Make deployment possible:** production addresses, database schema, filled-in `.env.example`, admin creation script (H1, H4).
3. **Prevent damage and abuse:** login rate limit, safe photo replacement, update validation, generic 500 messages (H3, H5, M2–M4).
4. **Fix admin session expiry** (M1).
5. **Finish the content:** the brand's own photos and About text.
6. **Clean up and protect:** remove the committed `node_modules`, back up photos, add tests for login and product management.
7. **Then extend:** several photos per product, editable contact details, search-engine support.
