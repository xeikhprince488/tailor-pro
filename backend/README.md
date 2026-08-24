# Tailor Pro System — Backend Architecture

This directory is designated for the future Node.js / Express / SQLite / Prisma backend service.

## Planned Structure
```
backend/
├── src/
│   ├── modules/
│   │   ├── auth/
│   │   ├── customers/
│   │   ├── orders/
│   │   ├── categories/
│   │   └── workers/
│   ├── controllers/
│   ├── services/
│   ├── routes/
│   ├── models/
│   └── index.ts
├── prisma/
│   └── schema.prisma
├── package.json
└── README.md
```

## Current Status
- Frontend is running in standalone frontend-only React state & mock-data mode.
- Database & REST API integration will be implemented here in future backend phases.
