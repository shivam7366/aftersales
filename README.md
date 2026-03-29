# AfterSales Frontend

Next.js 14 frontend for AfterSales Backend — built with Ant Design.

## Setup

```bash
npm install
```

Configure `.env.local`:
```
NEXT_PUBLIC_API_URL=http://localhost:8000/api
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your_google_client_id
```

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Role-based Routing

| Role | Dashboard |
|------|-----------|
| customer | /customer |
| admin | /admin |
| service_professional | /professional |

## Pages

### Auth
- `/auth/login` — Login
- `/auth/register` — Register
- `/auth/verify-otp` — OTP verification
- `/auth/forgot-password` — Forgot password
- `/auth/reset-password` — Reset password

### Customer
- `/customer` — Dashboard with stats
- `/customer/devices` — Manage devices (CRUD)
- `/customer/service-requests` — Create and track service requests, approve/reject quotes

### Admin
- `/admin` — Dashboard with all request stats
- `/admin/service-requests` — View all requests, assign professionals

### Service Professional
- `/professional` — Dashboard with assigned request stats
- `/professional/service-requests` — View assigned requests, start work, send quote, resolve

## Tech Stack
- Next.js 14 (App Router)
- TypeScript
- Ant Design 5
- Zustand (state management)
- Axios (API calls + interceptors for token refresh)
- js-cookie (JWT token storage)
- dayjs (date formatting)
