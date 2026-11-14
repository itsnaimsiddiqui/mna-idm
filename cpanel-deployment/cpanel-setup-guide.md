# MNA-IDM - cPanel Production Hosting & Setup Guide

**Institution:** Mowlavi Nazir Ahmed Ideal Dakhil Madrasha (মৌলভী নাজির আহমেদ আইডিয়াল দাখিল মাদ্রাসা)  
**Target Server:** s12018 (cPanel v136.0, Apache 2.4.71, MariaDB 11.4.13, Node.js 22.23.5, Linux el9)

---

## ১. ডাটাবেস প্রস্তুতকরণ (MariaDB 11.4 Setup via cPanel)

1. cPanel এ লগইন করুন এবং **MySQL® Database Wizard** অপশনে যান।
2. নতুন ডাটাবেস তৈরি করুন (যেমন: `username_mna_idm`).
3. নতুন ডাটাবেস ইউজার তৈরি করুন এবং একটি স্ট্রং পাসওয়ার্ড দিন (যেমন: `username_dbuser`).
4. ইউজারকে ডাটাবেসের সাথে সংযুক্ত করে **ALL PRIVILEGES** সিলেক্ট করে সেভ করুন।
5. cPanel থেকে **phpMyAdmin** ওপেন করুন।
6. বাম পাশের মেন্যু থেকে সদ্য তৈরি করা ডাটাবেসটি সিলেক্ট করুন।
7. উপরের মেন্যু থেকে **Import** ট্যাবে ক্লিক করুন।
8. `cpanel-deployment/schema.sql` ফাইলটি সিলেক্ট করে নিচে **Import** / **Go** বাটনে ক্লিক করুন।
   - এটি স্বয়ংক্রিয়ভাবে সকল ১৭টি টেবিল, ইনডেক্স, ফরেন কি এবং প্রাথমিক সিড ডাটা ইমপোর্ট করে দেবে।

---

## ২. ব্যাকএন্ড কনফিগারেশন ও ডিপ্লয়মেন্ট (Node.js 22 App)

1. cPanel এ যান এবং **"Setup Node.js App"** অপশনে ক্লিক করুন।
2. **Create Application** বাটনে ক্লিক করুন:
   - **Node.js version:** `22.23.5` (সিলেক্ট করুন)
   - **Application mode:** `Production`
   - **Application root:** `mna-idm-backend` (অথবা আপনার ডোমেইন অনুযায়ী পাথ)
   - **Application URL:** আপনার নির্ধারিত ডোমেইন বা সাবডোমেইন
   - **Application startup file:** `src/server.js`
3. cPanel **File Manager** এ গিয়ে `backend` ফোল্ডারের ফাইলগুলো `mna-idm-backend` ফোল্ডারে আপলোড করুন।
4. `backend/.env` ফাইলে আপনার তৈরি করা MariaDB ক্রেডেনশিয়াল দিন:
   ```env
   NODE_ENV=production
   PORT=5000
   HOST=127.0.0.1
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=username_dbuser
   DB_PASSWORD=your_strong_password
   DB_NAME=username_mna_idm
   DB_CONNECTION_LIMIT=25
   JWT_SECRET=mna_idm_super_production_secret_key_2026
   CORS_ORIGIN=https://yourdomain.com
   ```
5. Node.js App ম্যানেজার পেজে ফিরে এসে **"Run NPM Install"** বাটনে ক্লিক করুন অথবা টার্মিনাল থেকে `npm install` চালান।
6. **Restart** বাটনে ক্লিক করুন।

---

## ৩. ফ্রন্টএন্ড ডিপ্লয়মেন্ট (React White Modern UI)

1. লোকাল মেশিনে `frontend` ফোল্ডারে গিয়ে প্রোডাকশন বিল্ড রান করুন:
   ```bash
   cd frontend
   npm run build
   ```
2. বিল্ড সম্পন্ন হলে `frontend/dist` ফোল্ডারে তৈরি হওয়া ফাইলগুলো জিপ (zip) করুন।
3. cPanel এর `public_html` (অথবা আপনার সাবডোমেইনের রুট ফোল্ডারে) এই জিপ ফাইলটি আপলোড করে **Extract** করুন।
4. `cpanel-deployment/.htaccess` ফাইলটি `public_html` এর ভেতরে কপি করুন।
   - এটি স্বয়ংক্রিয়ভাবে HTTPS নিশ্চিত করবে, SPA রাউটিং হ্যান্ডেল করবে এবং `/api` রিকোয়েস্টগুলো ব্যাকএন্ডে রিভার্স প্রক্সি করবে।

---

## ৪. অ্যাডমিন লগইন ও প্রাথমিক ভেরিফিকেশন

- আপনার মাদ্রাসার ওয়েবসাইটের `/login` পেজে প্রবেশ করুন।
- প্রাথমিক অ্যাডমিন ক্রেডেনশিয়াল:
  - **Username:** `admin` (অথবা `admin@mna-idm.edu.bd`)
  - **Password:** `admin123`
- সিস্টেমে প্রবেশের পর সেটিংস পেজ থেকে অ্যাডমিনের পাসওয়ার্ড পরিবর্তন করে নিন।
- Settings পেজে গিয়ে MariaDB সংযোগ এবং EIIN নম্বর ভেরিফাই করে নিন।

---

## ৫. ফিউচার ফেজ (Phase-2 ও Phase-3) এক্সটেনসিবিলিটি

এই প্রজেক্টটির আর্কিটেকচার সম্পূর্ণ মডুলার এবং সার্ভিস লেয়ারে বিভক্ত:
- **Phase 2 (ফি ও হিসাবরক্ষণ, হাজিরা, এসএমএস গেটওয়ে):** 
  `backend/src/modules/` ফোল্ডারে সহজেই `fees/`, `attendance/`, `sms/` মডিউল যুক্ত করা যাবে।
- **Phase 3 (অনলাইন ভর্তি, রেজাল্ট পাবলিশিং পোর্টাল, মোবাইল অ্যাপ এপিআই):**
  বিদ্যমান MariaDB স্কিমার সাথে সরাসরি সংযুক্ত হয়ে নতুন কন্ট্রোলার ও রাউট যোগ করলেই কাজ করবে।
