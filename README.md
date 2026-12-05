# ApexJEE

ApexJEE is a study dashboard for JEE Main and Advanced, made by **Sandesh**.

## Using the website

Sign in with your username and password. Creating an account requires an invite code.

| Section | What you can do |
| --- | --- |
| Dashboard and Analytics | Review your progress, mock scores, and subject-wise performance. |
| Formula Hub | Search by subject and chapter, bookmark formulas, and track revision. |
| Sheets, Short Notes, and PYQs | Open or download study PDFs and previous-year question papers. Read written notes directly on the site. |
| Mock Test Tracker and Question Practice | Record mock results and log practice sessions by chapter. |
| Mistake Book | Record what went wrong and mark mistakes as resolved after reviewing them. |
| Revision Tracker and Goals | Track chapter revision and set study targets. |

## How it works

Next.js and React power the interface and server routes. NextAuth handles sign-in. Prisma connects to PostgreSQL on Supabase, which stores study resources and account-linked records such as mock scores, bookmarks, and revision logs. The site is hosted on Vercel.

## Local setup

Install Node.js and Bun, then clone this repository. Use a separate PostgreSQL database for development.

```bash
git clone https://github.com/SandeshBanala0811/JEE-Website.git
cd JEE-Website
bun install
```

Create a local `.env` with your own values.

```dotenv
SUPABASE_DATABASE_URL="<runtime PostgreSQL connection string>"
SUPABASE_DIRECT_URL="<direct PostgreSQL connection string>"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="<random secret for local sessions>"
INVITE_CODE="<invite code for local signup>"
```

Initialize a fresh development database and start the site.

```bash
bunx prisma db push
bunx next dev -p 3000
```

Open [localhost:3000](http://localhost:3000). A fresh database starts without the hosted site's study library and student records.

## Repository layout

- [`src/app`](src/app) contains pages and server routes.
- [`src/components/jee`](src/components/jee) contains the dashboard and study views.
- [`src/lib`](src/lib) contains chapter lists, authentication, and shared logic.
- [`prisma/schema.prisma`](prisma/schema.prisma) defines the database models.
