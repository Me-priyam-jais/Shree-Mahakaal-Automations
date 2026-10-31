# Shree Mahakaal Automations

Full MERN-style automation company website with:

- Express + MongoDB backend for auth, products, categories, reviews, cart, orders, favourites, and admin management
- Cloudinary-powered product and category image uploads from the admin workspace
- React + TypeScript frontend
- TailwindCSS + PostCSS + Autoprefixer styling
- Customer storefront, account workspace, checkout flow, and admin control center

## Project Structure

- `backend/`
  - Express API
  - MongoDB models and controllers
  - Auth, catalog, cart, order, and admin routes
- `frontend/`
  - Vite + React + TypeScript
  - Tailwind-based styling and motion
  - Public storefront and protected dashboards

## Setup

### 1. Backend env

Copy `backend/config/config.env.example` to `backend/config/config.env` and fill in your values.

Cloudinary fields are included there for admin image uploads:

- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `CLOUDINARY_PRODUCT_FOLDER`
- `CLOUDINARY_CATEGORY_FOLDER`

### 2. Install dependencies

Backend:

```powershell
cd backend
npm install
```

Frontend:

```powershell
cd frontend
npm install
```

### 3. Run the app

Backend:

```powershell
cd backend
npm run dev
```

Frontend:

```powershell
cd frontend
npm run dev
```

Or from the project root:

```powershell
npm run dev:backend
npm run dev:frontend
```

## Frontend Stack

- React with TypeScript
- Vite
- TailwindCSS
- PostCSS
- Autoprefixer

## Backend API Areas

- `GET /api/health`
- `POST /api/auth/signup`
- `POST /api/auth/verifyotp`
- `POST /api/auth/resendotp`
- `POST /api/auth/signin`
- `GET /api/auth/me`
- `GET /api/products`
- `GET /api/products/featured`
- `GET /api/categories`
- `GET /api/orders/my`
- `GET /api/users/cart`
- `GET /api/users/favourites`
- `GET /api/admin/dashboard`

## What's Included

- Automation company landing page
- Product catalogue with filters
- Product detail pages with reviews
- Signup, login, OTP verification, and password reset
- Cart and checkout flow
- User account area with orders, address, password, and favourites
- Admin dashboard for products, categories, orders, and users

## Validation

- Frontend TypeScript project build: `npx tsc -b`
- Frontend production build: `npm run build --prefix frontend`
- Backend syntax check: `node --check` over controllers, routes, middleware, utils, and models
