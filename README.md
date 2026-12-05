# DVS Client

Frontend web application for the **Digital Valuation System (DVS)**, built with **React**, **Vite**, **JavaScript**, and **Tailwind CSS**.

## Project Structure

```text
dvs_client/
├── index.html
├── package.json
├── vite.config.js
├── eslint.config.js
└── src/
    ├── api/         # Axios client & backend API modules
    ├── components/  # Reusable UI components
    ├── config/      # Environment configuration
    ├── context/     # React contexts (AuthContext)
    ├── features/    # Domain feature modules (auth, academics, valuation, reports)
    ├── layouts/     # Shared page shells
    ├── pages/       # Route-level pages
    ├── routes/      # Application routing
    └── utils/       # Storage and helper utilities
```

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and adjust `VITE_API_BASE_URL` if needed.
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Build and lint:
   ```bash
   npm run lint
   npm run build
   ```
