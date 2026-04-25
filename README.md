# 📡 BrandPulse — Brand Mention Tracker

A full-stack MERN application for tracking, analyzing, and managing brand mentions across social media and news sources.

## Features

- **Brand Management** — Create, edit, delete brands with keyword tracking
- **Mentions Tracking** — Full CRUD with source, sentiment, tags, and URL deduplication
- **Dashboard Analytics** — Sentiment/source breakdown, mentions-per-day chart, top tags
- **Advanced Filters** — Source, sentiment, tag, date range, full-text search
- **Pagination** — Server-side, works with all filters
- **Bulk Import** — Upload JSON or CSV files (handles thousands of records, skips duplicates)
- **Saved Views** — Save and reapply filter combinations
- **CSV Export** — Download filtered mentions as CSV

---

## Prerequisites

- **Node.js** >= 16
- **MongoDB** running locally on port 27017 (or a MongoDB Atlas URI)
- **npm** or **yarn**

---

## Installation

### 1. Clone / unzip the project

```bash
cd brandpulse
```

### 2. Backend setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env if needed (default MongoDB: mongodb://localhost:27017/brandpulse)
```

### 3. Frontend setup

```bash
cd ../frontend
npm install
```

---

## Running

### Start MongoDB (if local)

```bash
mongod
# or: brew services start mongodb-community
```

### Seed the database (optional but recommended)

```bash
cd backend
npm run seed
# Creates 3 brands + 2100 mentions
```

### Start the backend

```bash
cd backend
npm run dev     # development (nodemon)
# or
npm start       # production
```

Backend runs on **http://localhost:5000**

### Start the frontend

```bash
cd frontend
npm start
```

Frontend runs on **http://localhost:3000** and proxies `/api` to the backend.

---

## Project Structure

```
brandpulse/
├── backend/
│   ├── models/
│   │   ├── Brand.js
│   │   ├── Mention.js
│   │   └── SavedView.js
│   ├── routes/
│   │   ├── brands.js
│   │   ├── mentions.js
│   │   ├── dashboard.js
│   │   └── views.js
│   ├── server.js
│   ├── seed.js
│   ├── package.json
│   └── .env.example
└── frontend/
    ├── public/
    │   └── index.html
    └── src/
        ├── pages/
        │   ├── BrandsPage.js
        │   ├── DashboardPage.js
        │   ├── MentionsPage.js
        │   ├── ImportPage.js
        │   └── SavedViewsPage.js
        ├── services/
        │   └── api.js
        ├── styles/
        │   └── global.css
        ├── App.js
        └── index.js
```

---

## API Reference

### Brands
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/brands | List all brands with mention counts |
| POST | /api/brands | Create a brand |
| PUT | /api/brands/:id | Update a brand |
| DELETE | /api/brands/:id | Delete brand + all its mentions |

### Mentions
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/mentions | List with pagination + filters |
| POST | /api/mentions | Create a mention |
| GET | /api/mentions/:id | Get single mention |
| PUT | /api/mentions/:id | Update a mention |
| DELETE | /api/mentions/:id | Delete a mention |
| POST | /api/mentions/bulk | Bulk import (JSON array) |
| GET | /api/mentions/export | Download CSV (respects filters) |

**Mention query params:** `page`, `limit`, `brandId`, `source`, `sentiment`, `tag`, `startDate`, `endDate`, `search`

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/dashboard/:brandId | Analytics for a brand |

### Saved Views
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/views | Save a filter set |
| GET | /api/views/:brandId | List views for a brand |
| DELETE | /api/views/:id | Delete a view |

---

## Bulk Import Format

**JSON:**
```json
[
  {
    "source": "twitter",
    "author": "user123",
    "body": "Love this product!",
    "url": "https://twitter.com/user123/status/12345",
    "sentiment": "positive",
    "tags": ["product", "quality"],
    "posted_at": "2024-01-15T10:00:00Z"
  }
]
```

**CSV:**
```
source,author,body,url,sentiment,tags,posted_at
twitter,user1,"Love it!",https://twitter.com/...,positive,"product,quality",2024-01-15
```

> `brandId` is auto-assigned to the active brand during import via the UI.

---

## Environment Variables

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/brandpulse
NODE_ENV=development
```

---

## Tech Stack

- **Backend:** Node.js, Express.js, Mongoose (MongoDB)
- **Frontend:** React 18, React Router v6, Recharts, Axios
- **Database:** MongoDB with compound indexes for performance
