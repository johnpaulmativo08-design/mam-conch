# Sinag University Library Management System (prototype)

A clickable prototype of the library system for Sinag University (Group A). It works with the
Student Information System built by Group B: the library reads student records from the SIS and
sends each student's library clearance (Cleared / Not Cleared) back to it.

**Open it:** https://johnpaulmativo08-design.github.io/mam-conch/

**Sign-in:** librarian staff accounts are kept in the library database (Supabase). Records (books, loans, returns, obligations) are saved there. Students are read live from the SIS after connecting under Reports → SIS connection.

## What it covers
## Used JIRA for objectives

- **Borrowing and Returning**: a single borrowing screen (student, books, transaction) and a return
  screen with condition checks (good, damaged, missing).
- **Books**: search, add, edit and archive book records; copies and history per title.
- **Students**: each student's loans, obligations, clearance and history on one page.
- **Library clearance**: decided by the library and sent to the SIS; the SIS shows Pending until then.
- **Dashboard, reports, help and a first-time tour.**

