# MNA-IDM - Standard cPanel Deployment Guide

**Institution:** Mowlavi Nazir Ahmed Ideal Dakhil Madrasha (মৌলভী নাজির আহমেদ আইডিয়াল দাখিল মাদ্রাসা)  
**EIIN:** 131835  
**Version:** Phase 1 (Production Ready)

---

## ডিপ্লয়মেন্ট ফাইল পরিচিতি (`cpanel-deployment/`)

| ফাইল | সাইজ | বিবরণ |
|---|---|---|
| `backend.zip` | ~252 KB | সম্পূর্ণ ব্যাকএন্ড সোর্স কোড (node_modules ছাড়া হালকা জিপ ফাইল) |
| `backend-deploy.tar.gz` | ~242 KB | একই ব্যাকএন্ড সোর্স কোডের tar.gz ফরম্যাট |
| `frontend-dist.zip` | ~1.8 MB | ফ্রন্টএন্ড প্রডাকশন বিল্ড (HTML, CSS, JS, Logos) |
| `schema.sql` | ~31 KB | MariaDB/MySQL ডাটাবেস স্কিমা ও সিড ডাটা |
| `.htaccess` | ~2 KB | Apache রিভার্স প্রক্সি, HTTPS ও React SPA রাউটিং কনফিগ |

---

## ধাপ ১: ডাটাবেস সেটআপ (phpMyAdmin)

1. cPanel এ **MySQL® Database Wizard** থেকে নতুন ডাটাবেস ও ইউজার তৈরি করে **All Privileges** দিন।
2. **phpMyAdmin** ওপেন করে ডাটাবেসটি সিলেক্ট করুন।
3. **Import** ট্যাবে গিয়ে `schema.sql` ফাইলটি আপলোড করে ইমপোর্ট সম্পন্ন করুন।

---

## ধাপ ২: ব্যাকএন্ড ডিপ্লয়মেন্ট (Setup Node.js App)

1. **ফাইল আপলোড:**
   - cPanel **File Manager** থেকে আপনার হোম ডিরেক্টরিতে একটি ফোল্ডার করুন (যেমন: `mna-idm-backend`)।
   - `backend.zip` আপলোড করে **Extract** করুন।
2. **পরিবেশ ভ্যারিয়েবল (`.env`):**
   - `.env` ফাইলটি এডিট করে আপনার নতুন ডাটাবেসের নাম, ইউজার এবং পাসওয়ার্ড বসিয়ে সেভ করুন:
   ```env
   NODE_ENV=production
   PORT=5001
   HOST=127.0.0.1
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=your_cpanel_db_user
   DB_PASSWORD=your_db_password
   DB_NAME=your_cpanel_db_name
   JWT_SECRET=mna_idm_super_secret_jwt_key_2026_production_grade_random_hash
   CORS_ORIGIN=https://yourdomain.com
   ```
3. **Node.js App তৈরি ও ডিপেন্ডেন্সি ইনস্টল:**
   - cPanel এ **"Setup Node.js App"** এ যান ➔ **Create Application**:
     - **Node.js version:** `20.x` বা `22.x`
     - **Application mode:** `Production`
     - **Application root:** `mna-idm-backend`
     - **Application URL:** আপনার নির্ধারিত ডোমেইন বা সাবডোমেইন
     - **Application startup file:** `app.js`
   - **Create** বাটনে ক্লিক করুন।
   - পেজের নিচে থাকা **"Run NPM Install"** বাটনে ক্লিক করুন (অথবা টার্মিনালে ঢুকে `npm install` রান করুন)।
   - ইনস্টল শেষে **Restart** এ ক্লিক করুন।

---

## ধাপ ৩: ফ্রন্টএন্ড ডিপ্লয়মেন্ট (React Web App)

1. cPanel **File Manager** এ গিয়ে আপনার ডোমেইনের রুট ফোল্ডারে প্রবেশ করুন (যেমন: `public_html`)।
2. `frontend-dist.zip` ফাইলটি আপলোড করে **Extract** করুন।
3. `cpanel-deployment/.htaccess` ফাইলটি `public_html`-এ আপলোড করুন।

---

## অ্যাডমিন লগইন ক্রেডেনশিয়াল:
- **Username / Email:** `admin` (অথবা `admin@mna-idm.edu.bd`)
- **Password:** `admin123`
