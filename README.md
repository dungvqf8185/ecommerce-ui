# Cellphone Shop Frontend

Buyer-facing frontend for the TypeScript course project.

## Stack

- Vite 8
- TypeScript
- Tailwind CSS v4
- Plain DOM APIs
- No React, Next.js, Vue, router library, state library, or frontend unit test setup

## Run

Start the backend first:

```bash
cd apps/backend
npm start
```

Then start the frontend:

```bash
cd apps/frontend
npm install
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

Backend API URL defaults to:

```text
http://localhost:4000/api/v1
```

Override it with:

```text
VITE_API_BASE_URL=http://localhost:4000/api/v1
```

## Buyer Flows

- Browse products
- Search, category filter, sort
- Product detail
- Register, login, logout
- LocalStorage access token and refresh token
- Profile
- Cart
- Checkout
- Orders
