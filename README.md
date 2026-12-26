# Promise4u API

The NestJS API uses Prisma and MariaDB. The local API listens on port 4002 and the Next.js site and admin run on port 4001.

## Existing Promise4u database

The copied local database has been seeded and the Promise4u baseline has been recorded. Keep the database dedicated to this project. The first seed retires the copied public content, navigation and old enquiry records while preserving admin accounts and role assignments. Running the seed again preserves CMS edits.

For a separate copy of the old database, verify that the tables in the Promise4u baseline already exist before recording the baseline. The archived migration history is in `backup/copied-prisma-migrations`.

```sh
npx prisma migrate resolve --applied 20261203090000_promise4u_baseline
npm run seed
```

## Fresh database

Create an empty MariaDB database named `promise4u` or `promise4u_<suffix>`. Copy `.env.example` to `.env`, configure the database URL and set a unique JWT secret. Run these commands from `backend`.

```sh
npm ci
npx prisma migrate deploy
npm run seed
npm run start:dev
```

Set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in the environment before seeding to create an administrator on a fresh database. The password must contain at least 12 characters. Existing passwords are preserved.

## Enquiries and chat

Contact messages and care enquiries are stored in the Communications inbox. Set `MAIL_ENABLED=true` and configure the Promise4u SMTP sender and recipient to also send email notifications.

Set `OPENAI_API_KEY` and optionally `OPENAI_CHATBOT_MODEL` to enable AI replies. The assistant uses published service, FAQ and page content. When the model is unavailable, the assistant returns matching website information and links to the contact page.

The seed also installs the Careold page fields, slides, care plan cards, search and confirmation pages, and starter care guides. The layout seed adds missing records and preserves existing field values on reruns.
