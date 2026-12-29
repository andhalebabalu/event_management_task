# Event publisher

Users add events with photos and a publish date and time. An event stays out of the list until that moment, then appears by itself, and everyone sees its time in their own time zone. Admins manage all events and a nested category tree. Each account can be logged in from one browser at a time.

**Stack:** Node.js, Express 5, Sequelize (ORM), MySQL or MariaDB, Socket.IO, React 19, Vite, ESLint.

## Run it

You need Node.js 22.22 or newer and a running MySQL 8 or MariaDB 10.4+ server (XAMPP works).

```bash
npm install
npm run setup
npm start
```

Open http://localhost:4000. The API and the website share this address.

`npm run setup` creates `backend/.env`, the database, its tables and sample data, then builds the website. It assumes MySQL on `127.0.0.1:3306` with user `root` and no password. If yours differs, setup stops with a connection error: edit the `DB_` values in `backend/.env` and run it again.

### Accounts

| Role  | Username | Password    |
| ----- | -------- | ----------- |
| Admin | `admin`  | `Admin@123` |
| User  | `usera`  | `User@123`  |
| User  | `userb`  | `User@123`  |

### Importing the database file instead

`database/event_publisher.sql` holds the same tables and sample data. Import it with phpMyAdmin, or:

```bash
mysql -u root -p < database/event_publisher.sql
```

It creates the `event_publisher` database, and **replaces its tables if they already exist**. Still run `npm run setup` afterwards: it creates `backend/.env` and leaves existing data alone.

### Other commands

| Command            | What it does                                                       |
| ------------------ | ------------------------------------------------------------------ |
| `npm run dev`      | API on port 4000 and website on http://localhost:5173, both reload |
| `npm test`         | API tests, in separate `event_publisher_test_*` databases          |
| `npm run lint`     | ESLint                                                             |
| `npm run db:reset` | **Erases all data** and loads the sample data again                |

## Try the single login scenario

1. Log in as `usera` in Safari (or any browser).
2. Log in as `usera` in Chrome.
3. Safari immediately shows that you logged in from another browser and are logged out there. No refresh is needed.
4. Log in again in Safari, and Chrome gets the same message.

On one computer, two different browsers work, as does a normal window plus a private one.

## How it behaves

**Publishing.** Nothing stores a "published" flag. An event counts as published when its publish time has passed, so there is no scheduled job that could run late. An event with a past publish time is published right away.

**Time zones.** Publish times are stored in UTC.

- When adding an event, `2030-01-14T18:30` means 6:30 pm in the `timezone` sent with it, or in the user's saved zone. A value with an offset, such as `2030-01-14T18:30:00+05:30`, is used as it is.
- Lists show times in the user's saved zone. The website saves the browser's zone at login, and the picker at the top changes it. `?timezone=America/New_York` overrides it for one request.
- Daylight saving is handled. A time that is skipped when clocks go forward is rejected.

**Deleting.** Users can delete their own events, which moves them to the admin's trash. Admins choose between moving an event to the trash, where it can be restored, and deleting it with its photos permanently. Both ask for confirmation.

**Single login.** Logging in ends the account's previous session in the database and notifies that browser over a WebSocket. The old token is also refused by every API, so this holds even if the browser was offline.

**Login limit.** Five failed logins for one username from one address block that combination for 15 minutes. Change this in `backend/.env`. The counter is kept in memory, so restarting the server clears it.

**Photos.** 1 to 10 per event, JPG, PNG, WebP or GIF, 5 MB each. File contents are checked, not just the extension.

## API

Import `postman/event-publisher.postman_collection.json` into Postman. Run a login request first; its token is then used by the others.

All routes except login and health need `Authorization: Bearer <token>`.

| Method | Route                           | Purpose                                                                 |
| ------ | ------------------------------- | ----------------------------------------------------------------------- |
| POST   | `/api/auth/login`               | `username`, `password`, optional `timezone`                             |
| POST   | `/api/auth/logout`              | End the session                                                         |
| GET    | `/api/auth/me`                  | Current user                                                            |
| PATCH  | `/api/auth/me`                  | Change `timezone`                                                       |
| GET    | `/api/events`                   | Published events. `page`, `limit`, `search`, `timezone`                 |
| GET    | `/api/events/mine`              | Your own events, published or not                                       |
| POST   | `/api/events`                   | Add an event (multipart form, below)                                    |
| DELETE | `/api/events/:id`               | Delete your own event                                                   |
| GET    | `/api/categories`               | Category tree                                                           |
| GET    | `/api/admin/events`             | All events with user and media. `status`: `all`, `published`, `not_published`, `trash` |
| DELETE | `/api/admin/events/:id`         | `mode=temporary` or `mode=permanent` (required)                         |
| POST   | `/api/admin/events/:id/restore` | Restore from trash                                                      |
| GET    | `/api/admin/categories`         | Category tree                                                           |
| POST   | `/api/admin/categories`         | `name`, optional `parentId`                                             |
| GET    | `/api/health`                   | Check that the API is up                                                |

```bash
curl -X POST http://localhost:4000/api/events \
  -H "Authorization: Bearer <token>" \
  -F "title=Kite festival" \
  -F "description=Bring your own kite or borrow one." \
  -F "categoryId=1" \
  -F "publishAt=2030-01-14T18:30" \
  -F "timezone=Asia/Kolkata" \
  -F "photos=@first.jpg" \
  -F "photos=@second.jpg"
```

Errors share one shape. `errors` is present when specific fields are wrong:

```json
{
  "success": false,
  "code": "VALIDATION_ERROR",
  "message": "Some fields need attention.",
  "errors": [{ "field": "title", "message": "Title must be at least 3 characters." }]
}
```

## Project layout

```
backend/
  src/routes/       Endpoints and request schemas
  src/services/     Sessions, events and categories
  src/middleware/   Auth, validation, uploads, login limit, errors
  src/models/       Sequelize models
  src/realtime.js   WebSocket notifications
  scripts/          Database setup and sample data
  test/             API tests
frontend/src/       React pages and components
database/           SQL dump
postman/            API collection
```
