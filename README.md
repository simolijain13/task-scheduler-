# FieldFlow — Job & Task Scheduler

A clean, eye-friendly task scheduling web application for managing isolated jobs, team members, locations, timelines, and sub-tasks on both desktop and phone.

## Features

- **Isolated Jobs**: Every job starts completely blank with zero people or tasks carried over from previous jobs.
- **People Management & Selective Import**: Add people directly to a job (name, role/trade, phone number, notes) or selectively import people from any other saved job.
- **Task Fields & Sub-tasks**: Track **Work**, **People Involved**, **Location**, **Timeline** (start & target dates), **Status** (`To Do`, `In Progress`, `Completed`), and inline **Sub-tasks** checklists.
- **Multi-Field Filtering & Views**: Filter tasks by work text, person, location, timeline (`Overdue`, `Active Today`, `Next 7 Days`, `Later / Upcoming`, or custom date range), and status. Switch between **Fields Table** and **Schedule View**.
- **Installable App (PWA)**: Install onto Android, iPhone, or Windows Desktop directly from the browser (`manifest.webmanifest` + `sw.js` offline cache).
- **Notification Reminders**: Per-task reminder schedule (on due date, 1–2 days before, or daily at a chosen time), daily morning summary, in-app alert banners, and browser/device notifications via the **Reminders** center.
- **WhatsApp / SMS Reminder Preview**: Stage-2-ready reminder modal with pre-filled messages, copy button, and `wa.me` / `sms:` quick links.
- **Phone & Desktop Sync**: Responsive mobile card layout and shared local JSON persistence (`/api/jobs` -> `data/jobs.json`) plus `localStorage` fallback and JSON backup Export/Import.
- **Eye-Friendly Themes**: Calm Daylight palette and Soft Slate Dark mode toggle.

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:5173/` on your computer.

### Access on Your Phone (Same Wi-Fi)

`vite.config.ts` enables `server.host: true`. Start the dev server with:

```bash
npm run dev
```

Then open the **Network** URL printed in the terminal (for example, `http://<your-pc-ip>:5173/`) on your phone's browser.

### Production Build

```bash
npm run build
```
