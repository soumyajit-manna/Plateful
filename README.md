# Plateful — Full-Stack Food Ordering and Delivery Website

Plateful is a JavaScript monorepo containing a customer-facing food-ordering and delivery website, an authenticated admin dashboard, and an Express API backed by MongoDB. It can serve as an online ordering website for a cloud kitchen, but it does not implement the broader kitchen operations of a cloud-kitchen management system.

> **Project guide:** [Open the illustrated Plateful Project Guide (PDF)](./Plateful%20Project%20Guide.pdf). Its first page is a clickable contents index and it includes architecture, workflows, stack, setup, and a source-file catalog.

## Live customer app

[https://plateful-food.vercel.app/](https://plateful-food.vercel.app/)

## Live admin dashboard

[https://plateful-admin.onrender.com](https://plateful-admin.onrender.com)

The customer and admin apps call the API at `https://plateful-ymms.onrender.com`, the current Render service hostname.

## What is in this repository?

There are **three application parts**:

| Part | Folder | Purpose |
| --- | --- | --- |
| Customer web app | `frontend/` | Browse menu categories, manage a cart, sign in, check out, and view order status |
| Admin dashboard | `admin/` | Manage menu records and availability, review orders, and update order statuses |
| API and persistence | `backend/` | Express endpoints, MongoDB models, authentication, payment-session creation, email requests, and uploaded images |

Both web apps use React, Vite, React Router, Axios, and CSS. The backend uses Node.js, Express, Mongoose/MongoDB, JWT, bcrypt, Stripe, Multer, and EmailJS's HTTP API.

## Customer capabilities

- Browse food from MongoDB and filter it by category.
- Add and remove items from a persistent, account-specific cart.
- Register and sign in using a password hash and a JWT token.
- Enter delivery details and place orders using Stripe Checkout or cash on delivery.
- View previous orders and manually refresh delivery-status information.
- Receive welcome, order-confirmation, and status-update emails through EmailJS when configured.

## Admin capabilities

- Add and edit food records, upload images, change availability, and remove items.
- List orders and change their status to processing, out for delivery, or delivered.

Admin access uses backend-configured credentials and an eight-hour admin-role JWT. Food-management and admin-order endpoints require this token; keep the admin credentials and JWT secret on the backend only.

## Technology and languages

- **Language:** JavaScript (ES modules), JSX for React, and CSS.
- **Customer/admin UI:** React 18, Vite 5, React Router 6, Axios, React Toastify.
- **Server:** Node.js, Express 4, Mongoose 8.
- **Database:** MongoDB.
- **Authentication:** JWT and bcrypt; `validator` is used during registration.
- **Payments:** Stripe Checkout.
- **Uploads:** Multer memory storage for new images, stored in Cloudinary; legacy local images are served from `/images`.
- **Email:** EmailJS REST API (not Nodemailer).
- **Hosting configuration:** Vercel rewrite config for the customer SPA. The API and admin app are deployed separately; this repository does not include a root Render Blueprint.

## Repository map

```text
.
├── admin/       React/Vite admin dashboard
├── backend/     Express API, MongoDB models, uploads, and email helper
├── frontend/    React/Vite customer application and food imagery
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
- `frontend/vercel.json` configures SPA rewrites for the customer app. No root Render Blueprint or admin-host deployment manifest is included; configure those deployments separately.
- The order-status screen fetches the latest status when opened/refreshed; there is no WebSocket/push tracking.
- Stripe Checkout redirects to Stripe-hosted checkout. The return page retrieves and validates the stored Checkout Session; signed webhooks at `/api/order/webhook` are the authoritative payment/expiry updates. Configure `STRIPE_WEBHOOK_SECRET` in the backend host and subscribe to `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, and `checkout.session.expired`.
- Stripe account-level webhook destinations can receive matching events from other projects in the same account. Plateful Checkout Sessions include `metadata.application=plateful-web`; the Plateful webhook acknowledges events without that marker so other projects' payments are not treated as Plateful orders.
- Cash on delivery is available as a separate payment method. COD orders are created as unpaid and display as cash due on delivery; online orders are not sent to fulfillment until Stripe confirms payment.
- Food orders with a subtotal of ₹399 or more get free delivery. `PLATEFUL10` gives 10% off from ₹399; `PLATEFUL25` gives 25% off from ₹599. A ₹5 platform fee applies to every order. Discounts apply to the food subtotal, and the backend validates promotions and final totals for both Stripe and COD orders.
- Admins can mark menu items available or sold out. Sold-out items cannot be added to carts or checked out; the backend rechecks availability when the order is submitted. Existing menu records without an availability field remain available by default.
- Admins can edit menu names, descriptions, categories, prices, and optionally replace images. Existing images are retained unless a replacement is uploaded.
- Configure `ADMIN_USERNAME` and a strong `ADMIN_PASSWORD` (at least 16 characters) on the backend Render service only. The admin dashboard stores its short-lived token in tab-scoped session storage; never put admin credentials in the static admin site's environment or frontend code.
- The deployed API hostname preserves a legacy Tomato-era slug. The visible product name is **Plateful**; changing a deployed hostname or existing data/file names should be treated as a coordinated migration.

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
- **Admin dashboard:** deploy `admin/` as a static site on your chosen host. Its deployment configuration is not included in this repository.
- **Backend:** separate Render Node web service running `backend/server.js`, with the environment variables above and a persistent MongoDB connection. The service configuration is maintained outside this repository.
- **Uploaded images:** New food images are stored in Cloudinary, so they persist independently of backend restarts and redeploys. Configure the three `CLOUDINARY_*` variables on the backend service (currently hosted at `plateful-ymms.onrender.com`), not on the Vercel customer frontend. Existing food records that still reference local upload files continue to use `/images`; re-upload any legacy images that are already missing.

The deployed API hostname preserves a legacy Tomato-era slug. The visible product name is **Plateful**; changing a deployed hostname or existing data/file names should be treated as a coordinated migration.
