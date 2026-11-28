# MNA-IDM VPS Deployment Guide

## Requirements
- **Node.js:** `20.x` or `22.x`
- **Database:** MariaDB `10.11+` / `11.4+` (or MySQL `8.x`)
- **Process Manager:** PM2 (recommended)
- **Reverse Proxy:** Nginx (with Certbot SSL)

---

## 1. Clone & Database Setup

```bash
git clone https://github.com/itsnaimsiddiqui/mna-idm.git
cd mna-idm
```

Create a database and user in MariaDB/MySQL, then import the full schema + seed data (includes all tables, `teacher_class_assignments`, 18 subjects, EIIN `131835`, and demo accounts):

```bash
mysql -u <db_user> -p <db_name> < backend/src/database/migrations/001_initial_schema.sql
```

*(Note: Use `001_initial_schema.sql` directly rather than `npm run db:seed`, as the SQL file includes the complete dataset including `teacher_class_assignments`.)*

> If migrating existing data from the previous cPanel server, import the live DB dump (`.sql`) instead, and copy the uploaded files into `backend/uploads/photos/` and `backend/uploads/certificates/`.

---

## 2. Backend Setup

```bash
cd backend
npm install --omit=dev
cp .env.example .env
```

Edit `backend/.env` with production values:

```env
NODE_ENV=production
PORT=5001
HOST=127.0.0.1

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=<your_db_user>
DB_PASSWORD=<your_strong_db_password>
DB_NAME=<your_db_name>
DB_CONNECTION_LIMIT=20

JWT_SECRET=<generate-a-long-random-secret>
JWT_EXPIRES_IN=7d

# Comma-separated frontend origins allowed by CORS
CORS_ORIGIN=https://yourdomain.com

MAX_FILE_SIZE_MB=10
UPLOAD_DIR=uploads

INSTITUTION_NAME_EN=Mowlavi Nazir Ahmed Ideal Dakhil Madrasha
INSTITUTION_NAME_BN=মৌলভী নাজির আহমেদ আইডিয়াল দাখিল মাদ্রাসা
INSTITUTION_CODE=MNA-IDM
```

Start with PM2:

```bash
pm2 start src/server.js --name mna-idm-api
pm2 save
pm2 startup
```

Verify:

```bash
curl http://127.0.0.1:5001/api/health
```

---

## 3. Frontend Build

```bash
cd ../frontend
npm install
cp .env.example .env.production
```

Edit `frontend/.env.production`:
- **Same domain (recommended with Nginx proxy below):** `VITE_API_URL=/api`
- **Separate API subdomain:** `VITE_API_URL=https://api.yourdomain.com/api`

Build static files:

```bash
npm run build
```

Output will be in `frontend/dist/`.

---

## 4. Nginx Reverse Proxy Example (Same Domain)

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    root /var/www/mna-idm/frontend/dist;
    index index.html;

    client_max_body_size 10M;

    # Backend API
    location /api/ {
        proxy_pass http://127.0.0.1:5001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Uploaded photos & certificates
    location /uploads/ {
        proxy_pass http://127.0.0.1:5001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # React SPA fallback
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

Enable HTTPS with Certbot:

```bash
sudo certbot --nginx -d yourdomain.com
```

---

## 5. Default Login Credentials

| Role | Username / Email | Password |
|---|---|---|
| Super Admin | `admin` / `admin@mna-idm.edu.bd` | `admin123` |
| Teacher | `teacher_halim` / `abdul.halim@mna-idm.edu.bd` | `admin123` |
| Staff | `staff_office` / `office@mna-idm.edu.bd` | `admin123` |

> **Important:** Change default passwords immediately after going live.
