# Plateful — Full-Stack Food Delivery Platform

Plateful is a JavaScript monorepo containing a customer food-ordering website, an admin dashboard, and an Express API backed by MongoDB.

> **Project guide:** [Open the illustrated Plateful Project Guide (PDF)](./Plateful%20Project%20Guide.pdf). Its first page is a clickable contents index and it includes architecture, workflows, stack, setup, and a source-file catalog.

## Live customer app

[https://plateful-food.vercel.app/](https://plateful-food.vercel.app/)

The customer and admin apps call the API at `https://plateful-ymms.onrender.com`, the current Render service hostname.

## What is in this repository?

There are **three application parts**:

| Part | Folder | Purpose |
| --- | --- | --- |
| Customer web app | `frontend/` | Browse menu categories, manage a cart, sign in, check out, and view order status |
| Admin dashboard | `admin/` | Add/remove food items, browse the menu records, and update order statuses |
| API and persistence | `backend/` | Express endpoints, MongoDB models, authentication, payment-session creation, email requests, and uploaded images |

Both web apps use React, Vite, React Router, Axios, and CSS. The backend uses Node.js, Express, Mongoose/MongoDB, JWT, bcrypt, Stripe, Multer, and EmailJS's HTTP API.

## Customer capabilities

- Browse food from MongoDB and filter it by category.
- Add and remove items from a persistent, account-specific cart.
- Register and sign in using a password hash and a JWT token.
- Enter delivery details and begin a Stripe Checkout session.
- View previous orders and manually refresh delivery-status information.
- Receive welcome emails, COD confirmations, Stripe payment-success/failure emails, and admin order-status updates through EmailJS when configured.

## Admin capabilities

- Add food records with a name, description, price, category, and uploaded image.
- List and remove food records.
- List orders and change their status to processing, out for delivery, or delivered.

**Important:** the current admin UI/API does not implement admin login or role-based authorization. Do not expose its management endpoints to an untrusted public audience without adding server-side access control.

## Technology and languages

- **Language:** JavaScript (ES modules), JSX for React, and CSS.
- **Customer/admin UI:** React 18, Vite 5, React Router 6, Axios, React Toastify.
- **Server:** Node.js, Express 4, Mongoose 8.
- **Database:** MongoDB.
- **Authentication:** JWT and bcrypt; `validator` is used during registration.
- **Payments:** Stripe Checkout.
- **Uploads:** Multer memory storage for new images, stored in Cloudinary; legacy local images are served from `/images`.
- **Email:** EmailJS REST API (not Nodemailer).
- **Hosting configuration:** Vercel rewrite config for the customer SPA and a Render Blueprint for static frontend/admin sites. The API is configured as a separate Render service.

## Repository map

```text
.
├── admin/       React/Vite admin dashboard
├── backend/     Express API, MongoDB models, uploads, and email helper
├── frontend/    React/Vite customer application and food imagery
├── render.yaml  Render Blueprint for the two static web apps
├── README.md    Project overview and runbook
└── Plateful Project Guide.pdf
```

Each app has its own `package.json` and lockfile. Install dependencies from the app's own directory; there is no root application package manifest.

## Run locally

Use Node.js 18 or newer. In three separate terminals:

```powershell
# Terminal 1 — API
cd backend
npm install
npm run server

# Terminal 2 — customer app
cd frontend
npm install
npm run dev

# Terminal 3 — admin dashboard
cd admin
npm install
npm run dev
```

The backend listens on `PORT` or port `4000`. The frontend/admin currently point to the deployed Render API hostname; change their API base URL for a local backend when needed.

### Backend environment

Create `backend/.env` locally (never commit it) or configure the same values in the backend hosting service:

| Variable | Purpose |
| --- | --- |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign and verify login tokens |
| `ADMIN_USERNAME` | Admin dashboard username; backend service only |
| `ADMIN_PASSWORD` | Admin dashboard password (at least 16 characters); backend service only |
| `STRIPE_SECRET_KEY` | Stripe server-side API key |
| `STRIPE_WEBHOOK_SECRET` | Signing secret for the Stripe webhook at `/api/order/webhook` |
| `EMAILJS_SERVICE_ID` | EmailJS service identifier |
| `EMAILJS_PUBLIC_KEY` | EmailJS public key |
| `EMAILJS_PRIVATE_KEY` | EmailJS private/access key |
| `EMAILJS_WELCOME_TEMPLATE_ID` | Welcome-email template |
| `EMAILJS_ORDER_TEMPLATE_ID` | Order and status email template |
| `FRONTEND_URL` | Optional customer-app URL for Stripe success/cancel redirects; defaults to the live Plateful site |
| `BACKEND_URL` | Optional public backend origin used to resolve legacy food-image paths; defaults to the current Render API |
| `PORT` | Optional API port; defaults to `4000` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret; keep private |

The repository does not include a `.env` file. Keep all real credentials in local environment files or hosting-provider secret settings.

## API route overview

| Method and path | Role |
| --- | --- |
| `POST /api/user/register`, `/api/user/login` | Create an account or issue a login token |
| `POST /api/admin/login` | Issue an 8-hour admin token using backend environment credentials |
| `GET /api/food/list` | Read menu items |
| `POST /api/food/add`, `/api/food/remove`, `PATCH /api/food/availability`, `/api/food/update` | Admin token required |
| `POST /api/cart/add`, `/remove`, `/get` | Read or change the signed-in user's cart |
| `POST /api/order/place` | Reprice submitted item IDs from MongoDB and create a Stripe or COD order |
| `POST /api/order/verify` | Authenticated Stripe Checkout Session verification |
| `POST /api/order/cancel-checkout` | Authenticated cancellation/expiry of an unpaid Checkout Session |
| `POST /api/order/webhook` | Verify signed Stripe payment and checkout-expiry events |
| `POST /api/order/userorders` | List the signed-in user's orders |
| `GET /api/order/list`, `POST /api/order/status` | Admin token required |

Cart and user-order routes use customer JWT middleware. Food management and admin-order routes require a separate admin-role JWT sent as `Authorization: Bearer <token>`. Public customer registration cannot create an admin account.

## Current implementation notes

- The checkout return URL is configured with `FRONTEND_URL`; its default is the live Plateful Vercel site.
- Order emails are sent for successful COD order creation, Stripe payment success/failure, and actual admin fulfillment-status changes; Stripe checkout-pending emails are not sent. The order template includes item photos, quantities, billing totals/fees, contact and delivery details, payment method/status, timestamps, and one Explore the menu button linking to `https://plateful-food.vercel.app/`. To activate this layout, replace the HTML body in the EmailJS order template matching `EMAILJS_ORDER_TEMPLATE_ID` with `backend/templates/order-update.html`, set its recipient to `{{to_email}}` and subject to `{{subject}}`, and preserve the double-brace variables/sections. The welcome email's existing content remains unchanged. Product images use public HTTPS URLs; set `BACKEND_URL` if legacy `/images` links need a different API origin.
- `render.yaml` defines static-site services for `frontend/` and `admin/`; it does not define the backend service or its environment variables.
- The order-status screen fetches the latest status when opened/refreshed; there is no WebSocket/push tracking.
- Stripe Checkout redirects to Stripe-hosted checkout. The return page retrieves and validates the stored Checkout Session; signed webhooks at `/api/order/webhook` are the authoritative payment/expiry updates. Configure `STRIPE_WEBHOOK_SECRET` in the backend host and subscribe to `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, and `checkout.session.expired`.
- Stripe account-level webhook destinations can receive matching events from other projects in the same account. Plateful Checkout Sessions include `metadata.application=plateful-web`; the Plateful webhook acknowledges events without that marker so other projects' payments are not treated as Plateful orders.
- Cash on delivery is available as a separate payment method. COD orders are created as unpaid and display as cash due on delivery; online orders are not sent to fulfillment until Stripe confirms payment.
- Food orders with a subtotal of ₹399 or more get free delivery. `PLATEFUL10` gives 10% off from ₹399; `PLATEFUL25` gives 25% off from ₹599. A ₹5 platform fee applies to every order. Discounts apply to the food subtotal, and the backend validates promotions and final totals for both Stripe and COD orders.
- Admins can mark menu items available or sold out. Sold-out items cannot be added to carts or checked out; the backend rechecks availability when the order is submitted. Existing menu records without an availability field remain available by default.
- Admins can edit menu names, descriptions, categories, prices, and optionally replace images. Existing images are retained unless a replacement is uploaded.
- Configure `ADMIN_USERNAME` and a strong `ADMIN_PASSWORD` (at least 16 characters) on the backend Render service only. The admin dashboard stores its short-lived token in tab-scoped session storage; never put admin credentials in the static admin site's environment or frontend code.
- The API hostname and Render Blueprint service identifiers preserve the old Tomato-era slug. The visible product name is **Plateful**; service hostnames and existing data/file names should only be renamed as a coordinated deployment/data migration.

## Build and lint

```powershell
cd frontend
npm run build
npm run lint

cd ..\admin
npm run build
npm run lint
```

The production build output is written to each app's `dist/` folder. Those generated files are build artifacts, not the editable source of truth.

## Deployment

- **Customer app:** Vercel, `frontend/`; `frontend/vercel.json` rewrites SPA paths to `index.html`.
- **Admin dashboard:** Render static site, `admin/`, as declared in `render.yaml`.
- **Backend:** separate Render Node web service running `backend/server.js`, with the environment variables above and a persistent MongoDB connection.
- **Uploaded images:** New food images are stored in Cloudinary, so they persist independently of backend restarts and redeploys. Configure the three `CLOUDINARY_*` variables on the backend service (currently hosted at `plateful-ymms.onrender.com`), not on the Vercel customer frontend. Existing food records that still reference local upload files continue to use `/images`; re-upload any legacy images that are already missing.

The Render Blueprint uses legacy Tomato-named service identifiers. Keep those identifiers if they still refer to the live services; changing a service name can affect its URL and deployment configuration.
