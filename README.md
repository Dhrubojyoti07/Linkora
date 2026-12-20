# Linkora — URL Shortener & Analytics SaaS

Production-minded URL Shortener SaaS built with React, Vite, Tailwind CSS, Recharts, Motion, Hugeicons, Express.js, and MongoDB Atlas (strictly isolated to the `linkora` database).

## Project Structure

```text
linkora/
├── backend/
│   ├── src/
│   │   ├── config/          # Zod env validation & isolated MongoDB (`linkora`) connection
│   │   ├── controllers/     # HTTP request/response handlers
│   │   ├── middleware/      # JWT auth, role guard, CSRF protection, rate limiting, errors
│   │   ├── models/          # Mongoose models (`users`, `links`, `click_events`, `refresh_tokens`, `sessions`)
│   │   ├── routes/          # Express route definitions
│   │   ├── services/        # Business logic & MongoDB aggregation pipelines
│   │   ├── utils/           # Crypto, URL/SSRF validator, password hashing, UA/Geo parsing
│   │   ├── validators/      # Zod schemas
│   │   ├── app.js
│   │   └── server.js
│   └── tests/               # Jest + Supertest integration & DB isolation tests
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── analytics/   # Date range filters
│   │   │   ├── auth/        # Protected route wrapper
│   │   │   ├── charts/      # 5 Recharts visualizations in `src/components/charts`
│   │   │   ├── layout/      # Dark sidebar & light workspace layout
│   │   │   ├── links/       # Shorten URL form, table, edit modal, QR modal
│   │   │   └── ui/          # Reusable UI primitives
│   │   ├── context/         # AuthContext
│   │   ├── pages/           # Landing, Login, Signup, Unlock, Dashboard, Links, Analytics, Settings
│   │   ├── services/        # Centralized API client with CSRF & refresh-token retry
│   │   └── types/
│   └── vercel.json          # SPA rewrite rules for Vercel
├── backend.env.example
├── frontend.env.example
├── render.yaml
└── DEPLOYMENT.md
```

## Local Development

1. **Backend**
   ```bash
   cp backend.env.example backend/.env
   # Edit backend/.env with your MongoDB Atlas URI and local secrets
   cd backend
   npm install
   npm run dev
   ```

2. **Frontend**
   ```bash
   cp frontend.env.example frontend/.env
   cd frontend
   npm install
   npm run dev
   ```

3. **Run Tests & Linters**
   ```bash
   cd backend && npm test && npm run lint
   cd ../frontend && npm run lint && npm run build
   ```

See [DEPLOYMENT.md](./DEPLOYMENT.md) for complete MongoDB Atlas, Render, and Vercel deployment instructions.
