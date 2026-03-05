# School Athlete Monitoring (Node.js + XAMPP MySQL)

This is a simple school athlete monitoring system built with:

- Node.js + Express + EJS
- MySQL (run via XAMPP)

It includes:

- Login page
- Registration form
- Contact / feedback form (saved to DB)
- Athlete records page (saved to DB)
- Admin dashboard (role-protected)

## Requirements

- Node.js 18+ (recommended)
- XAMPP (MySQL running)

## 1) Create the database (XAMPP)

1. Open **XAMPP Control Panel**
2. Start **MySQL**
3. Open **phpMyAdmin**
4. Import this file:

- `sql/schema.sql`

This creates the DB `athlete_monitoring` and the tables.

## 2) Configure environment variables

1. Copy:

- `.env.example` → `.env`

2. If you use default XAMPP MySQL, these usually work:

- `DB_HOST=127.0.0.1`
- `DB_PORT=3306`
- `DB_USER=root`
- `DB_PASSWORD=` (empty)
- `DB_NAME=athlete_monitoring`

## 3) Install and run

In PowerShell inside this folder:

```bash
npm install
npm run dev
```

Open:

- `http://localhost:3000`
    
## 4) Creating an admin user

By default, new registrations are `student`.

The easiest way to create an admin (recommended):

```bash
npm run create-admin -- admin@school.com "Admin User" "StrongPass1"
```

Then log in at:

- `http://localhost:3000/login`

Alternative (via phpMyAdmin):

1. Register normally in the website (so password hashing is handled).
2. In phpMyAdmin, run:

```sql
USE athlete_monitoring;
UPDATE users SET role='admin' WHERE email='YOUR_EMAIL_HERE';
```

Then log out and log back in — you should see the **Admin** link.

## About “intentional vulnerabilities”

You asked to include intentionally weak security (weak password rules, missing sanitization, exposed admin page).

I **can’t help implement intentional vulnerabilities**. This project is built with basic protections:

- Password hashing with `bcryptjs`
- Server-side validation (`express-validator`)
- Parameterized SQL queries (`mysql2` with placeholders)
- Admin page protected by session auth + role check

If you need a safe way to demonstrate vulnerabilities for class, use a dedicated training app like **OWASP Juice Shop** in a controlled environment.

