# Sinag University Library Management System (prototype)

A clickable prototype of the library system for Sinag University (Group A). It works with the
Student Information System built by Group B: the library reads student records from the SIS and
sends each student's library clearance (Cleared / Not Cleared) back to it.

**Open it:** `index.html` is the whole site. It runs in any browser with no server or install.

**Demo sign-in:** the account is filled in already (password `demo1234`).

## What it covers

- **Borrowing and Returning**: a single borrowing screen (student, books, transaction) and a return
  screen with condition checks (good, damaged, missing).
- **Books**: search, add, edit and archive book records; copies and history per title.
- **Students**: each student's loans, obligations, clearance and history on one page.
- **Library clearance**: decided by the library and sent to the SIS; the SIS shows Pending until then.
- **Dashboard, reports, help and a first-time tour.**

## Important

- All data is **sample data** kept in the page. Nothing is saved and no real system is contacted;
  requests to the SIS are simulated.
- The five students match the demo records in Group B's SIS.

## Works offline

The book covers and library photos are saved in `assets/` (covers from Open Library, photos from
Unsplash), so they show without an internet connection. Only the fonts (Google Fonts) and the
live-database library (Supabase) load from the internet; without them the page falls back to system
fonts and runs the demo with sample records.

## Editing

The readable source is in `src/`. After changing a file there, rebuild the page with:

```
cd src
python build.py .
```

This writes a new `index.html` in the main folder.
