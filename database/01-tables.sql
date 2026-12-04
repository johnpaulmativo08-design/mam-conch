-- =====================================================================
-- Sinag University Library — database setup, step 1 of 3: tables
--
-- How to run: Supabase → SQL Editor → New query → paste this whole file → Run.
-- Run it once, on an empty project. It is wrapped in one transaction, so if
-- anything fails nothing is left half-created.
--
-- What it does, in plain language:
--   * Creates the library's own tables: staff, borrowers, books, copies,
--     loans (borrowing and returns), obligations and clearance sends.
--   * Locks every table. Only signed-in library staff can read or change
--     anything; the public key used by the website sees nothing without a
--     staff login. Nobody can delete history (loans, obligations, sends).
--   * Loads the same sample records as the prototype: the 5 students from
--     Group B's SIS and the 8 sample books.
--
-- Students belong to Group B's SIS. The borrowers table is only the library's
-- copy of the few details it needs (name, course, year level, enrollment),
-- refreshed from the SIS. Clearance is decided here and sent to the SIS.
--
-- Step 2 (next file) adds the borrowing and returning rules as database
-- functions. Step 3 connects the website.
-- =====================================================================
begin;

-- ---------- Tables ----------

-- Library staff accounts (people who can sign in). Linked to Supabase Auth.
create table public.staff (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  full_name  text not null,
  role       text not null default 'librarian' check (role in ('librarian', 'admin')),
  created_at timestamptz not null default now()
);

-- The library's copy of student details from the SIS (9-digit student numbers).
create table public.borrowers (
  student_id        text primary key check (student_id ~ '^\d{9}$'),
  full_name         text not null,
  course            text not null,
  year_level        text not null,
  enrollment_status text not null check (enrollment_status in ('Enrolled', 'Not Enrolled')),
  synced_at         timestamptz not null default now()
);

-- One row per title.
create table public.books (
  id          text primary key check (id ~ '^BK-\d{5}$'),
  title       text not null,
  author      text not null,
  isbn        text not null unique,
  subject     text not null,
  publisher   text,
  pub_year    int check (pub_year between 1400 and 2100),
  shelf       text not null,
  description text,
  archived_at timestamptz,             -- set = archived (Jira LIB-29); history is kept
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- One row per physical copy of a title.
create table public.copies (
  id        bigint generated always as identity primary key,
  book_id   text not null references public.books(id),
  copy_code text not null,
  status    text not null default 'on_shelf'
            check (status in ('on_shelf', 'on_loan', 'repair', 'missing', 'withdrawn')),
  unique (book_id, copy_code)
);

-- One row per borrowing. Returning fills in returned_on and return_condition.
create table public.loans (
  tx               text primary key check (tx ~ '^TX-\d{4}-\d{4}$'),
  student_id       text not null references public.borrowers(student_id),
  copy_id          bigint not null references public.copies(id),
  borrowed_on      date not null,
  due_on           date not null,
  returned_on      date,
  return_condition text check (return_condition in ('good', 'damaged', 'missing')),
  damage_notes     text,
  processed_by     uuid references auth.users(id),
  created_at       timestamptz not null default now(),
  check (due_on > borrowed_on),
  check ((returned_on is null) = (return_condition is null)),
  check (return_condition is distinct from 'damaged' or coalesce(trim(damage_notes), '') <> '')
);
-- A copy can be on only one open loan at a time.
create unique index loans_one_open_per_copy on public.loans (copy_id) where returned_on is null;
create index loans_student on public.loans (student_id);

-- Things a student must settle. Pending ones block borrowing or clearance.
create table public.obligations (
  id              text primary key check (id ~ '^OB-\d{4}$'),
  student_id      text not null references public.borrowers(student_id),
  book_id         text not null references public.books(id),
  loan_tx         text references public.loans(tx),
  type            text not null check (type in ('Unreturned Book', 'Overdue Book', 'Missing Book', 'Damaged Book')),
  status          text not null default 'Pending' check (status in ('Pending', 'Resolved')),
  due_on          date not null,
  required_action text not null,
  resolved_on     date,
  resolved_by     uuid references auth.users(id),
  check ((status = 'Resolved') = (resolved_on is not null))
);
create index obligations_student on public.obligations (student_id);

-- Every attempt to send a clearance decision to the SIS, kept as a log.
create table public.clearance_sends (
  id         bigint generated always as identity primary key,
  student_id text not null references public.borrowers(student_id),
  decision   text not null check (decision in ('Cleared', 'Not Cleared')),
  reasons    text[] not null default '{}',
  result     text not null check (result in ('sent', 'failed', 'rejected')),
  http_code  int,
  sent_at    timestamptz not null default now(),
  sent_by    uuid references auth.users(id)
);
create index clearance_sends_student on public.clearance_sends (student_id, sent_at desc);

-- ---------- Read-only views (they follow the same access rules as the tables) ----------

-- Books currently out, with days overdue.
create view public.current_loans with (security_invoker = true) as
select l.tx, l.student_id, c.book_id, c.copy_code, l.borrowed_on, l.due_on,
       greatest(0, current_date - l.due_on) as days_overdue
from public.loans l
join public.copies c on c.id = l.copy_id
where l.returned_on is null;

-- Copies per title: total, on the shelf, on loan, out of circulation.
create view public.book_availability with (security_invoker = true) as
select b.id as book_id,
       count(c.id)                                                  as total_copies,
       count(c.id) filter (where c.status = 'on_shelf')             as on_shelf,
       count(c.id) filter (where c.status = 'on_loan')              as on_loan,
       count(c.id) filter (where c.status in ('repair', 'missing', 'withdrawn')) as out_of_circulation
from public.books b
left join public.copies c on c.book_id = b.id
group by b.id;

-- What the SIS currently shows for each student: the last successful send, or Pending.
create view public.sis_clearance with (security_invoker = true) as
select br.student_id,
       coalesce(s.decision, 'Pending') as sis_shows,
       s.sent_at                       as last_sent
from public.borrowers br
left join lateral (
  select decision, sent_at from public.clearance_sends cs
  where cs.student_id = br.student_id and cs.result = 'sent'
  order by sent_at desc limit 1
) s on true;

-- ---------- Access rules ----------

create schema if not exists private;
grant usage on schema private to authenticated;

-- True when the signed-in user is listed in staff.
create or replace function private.is_staff()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff where user_id = (select auth.uid()));
$$;
revoke all on function private.is_staff() from public;
grant execute on function private.is_staff() to authenticated;

-- Nobody gets anything by default.
revoke all on public.staff, public.borrowers, public.books, public.copies, public.loans,
              public.obligations, public.clearance_sends from anon, authenticated;
revoke all on public.current_loans, public.book_availability, public.sis_clearance from anon, authenticated;

-- Staff table: a signed-in person can only see their own staff row. Rows are added by the admin in SQL.
alter table public.staff enable row level security;
grant select on public.staff to authenticated;
create policy "own staff row" on public.staff for select to authenticated
  using (user_id = (select auth.uid()));

-- Library tables: staff can read; staff can add and update; nobody deletes.
do $$
declare t text;
begin
  foreach t in array array['borrowers', 'books', 'copies', 'loans', 'obligations', 'clearance_sends'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update on public.%I to authenticated', t);
    execute format('create policy "staff read" on public.%I for select to authenticated using ((select private.is_staff()))', t);
    execute format('create policy "staff add" on public.%I for insert to authenticated with check ((select private.is_staff()))', t);
    execute format('create policy "staff update" on public.%I for update to authenticated using ((select private.is_staff())) with check ((select private.is_staff()))', t);
  end loop;
end $$;
-- The clearance log is append-only.
revoke update on public.clearance_sends from authenticated;

grant select on public.current_loans, public.book_availability, public.sis_clearance to authenticated;
grant usage on all sequences in schema public to authenticated;

-- ---------- Sample records (same as the prototype) ----------

insert into public.borrowers (student_id, full_name, course, year_level, enrollment_status) values
  ('202614016', 'Jasmine Eliza Lambanog Ramirez', 'Bachelor of Science in Information Technology', 'Fourth Year', 'Not Enrolled'),
  ('202614996', 'Mae Zhugat Fhukeko',             'Bachelor of Science in Psychology',            'First Year',  'Enrolled'),
  ('202614148', 'Florence Bilat Florentino',      'Bachelor of Science in Hospitality Management','Fourth Year', 'Enrolled'),
  ('202614067', 'Jaimeeluz Praning Ronquillo',    'Bachelor of Science in Information Technology', 'Irregular',  'Enrolled'),
  ('202614138', 'ArmalynJoy Krungkrung Sallutan', 'Bachelor of Science in Information Technology', 'Fourth Year', 'Enrolled');

insert into public.books (id, title, author, isbn, subject, publisher, pub_year, shelf) values
  ('BK-10234', 'Clean Code',                 'Robert C. Martin',    '978-0132350884', 'Software Engineering',   'Prentice Hall', 2008, 'A-12'),
  ('BK-10421', 'Data Structures',            'Mark A. Weiss',       '978-0132576277', 'Computer Science',       'Pearson',       2011, 'B-04'),
  ('BK-10567', 'Designing Interfaces',       'Jenifer Tidwell',     '978-1492051961', 'Design',                 'O''Reilly',     2020, 'D-02'),
  ('BK-10678', 'Introduction to Algorithms', 'T. H. Cormen et al.', '978-0262046305', 'Computer Science',       'MIT Press',     2022, 'B-09'),
  ('BK-10712', 'Database System Concepts',   'A. Silberschatz',     '978-0078022159', 'Information Technology', 'McGraw-Hill',   2019, 'C-03'),
  ('BK-10755', 'Principles of Marketing',    'Philip Kotler',       '978-0135766699', 'Business',               'Pearson',       2020, 'E-07'),
  ('BK-10790', 'Computer Networks',          'A. S. Tanenbaum',     '978-0132126953', 'Information Technology', 'Pearson',       2010, 'C-08'),
  ('BK-10812', 'Financial Accounting',       'J. Weygandt',         '978-1119594604', 'Business',               'Wiley',         2019, 'E-02'),
  -- added from Open Library
  ('BK-10830', 'The Pragmatic Programmer', 'Andrew Hunt', '978-0132119177', 'Software Engineering', 'PEARSON INDIA', 1999, 'A-20'),
  ('BK-10833', 'Code Complete', 'Steve McConnell', '978-0735691254', 'Software Engineering', 'Microsoft GmbH', 1993, 'A-21'),
  ('BK-10836', 'Design Patterns', 'Erich Gamma', '978-0201485370', 'Software Engineering', 'AW', 1995, 'A-22'),
  ('BK-10839', 'Refactoring', 'Martin Fowler', '978-0201485677', 'Software Engineering', 'Addison-Wesley Professional', 1999, 'A-23'),
  ('BK-10842', 'Head First Java', 'Kathy Sierra', '978-0596004651', 'Software Engineering', 'O''Reilly Media', 2003, 'A-24'),
  ('BK-10845', 'Python Crash Course', 'Eric Matthes', '978-1593279288', 'Software Engineering', 'No Starch Press', 2019, 'A-25'),
  ('BK-10848', 'Eloquent JavaScript', 'Marijn Haverbeke', '978-1593276614', 'Software Engineering', 'No Starch Press, Incorporated', 2009, 'A-26'),
  ('BK-10851', 'Structure and Interpretation of Computer Programs', 'Harold Abelson', '978-0070004221', 'Computer Science', 'MIT Press Ltd', 1985, 'B-20'),
  ('BK-10854', 'Artificial Intelligence: A Modern Approach', 'Stuart J. Russell', '978-0130803023', 'Computer Science', 'CreateSpace Independent Publishing Platform', 1994, 'B-21'),
  ('BK-10857', 'Computer Systems: A Programmer''s Perspective', 'Randal E. Bryant', '978-0134092669', 'Computer Science', 'Pearson', 2015, 'B-22'),
  ('BK-10860', 'The C Programming Language', 'Brian W. Kernighan', '978-0133086232', 'Computer Science', 'Prentice Hall PTR', 1978, 'B-23'),
  ('BK-10863', 'Operating System Concepts', 'Abraham Silberschatz', '978-0471364146', 'Information Technology', 'John Wiley and Sons (WIE)', 1988, 'C-20'),
  ('BK-10866', 'Fundamentals of Database Systems', 'Ramez Elmasri', '978-0321122261', 'Information Technology', 'Pearson Education, Limited', 1989, 'C-21'),
  ('BK-10869', 'Cryptography and Network Security', 'William Stallings', '978-0134444284', 'Information Technology', 'Pearson Education', 2006, 'C-22'),
  ('BK-10872', 'Systems Analysis and Design', 'Kenneth E. Kendall', '978-0136089162', 'Information Technology', 'Pearson', 1988, 'C-23'),
  ('BK-10875', 'Information Technology Project Management', 'Kathy Schwalbe', '978-0760011805', 'Information Technology', 'Course Technology', 1999, 'C-24'),
  ('BK-10878', 'Don''t Make Me Think', 'Steve Krug', '978-0321965516', 'Design', 'New Riders Press', 2000, 'D-20'),
  ('BK-10881', 'The Psychology of Everyday Things', 'Donald A. Norman', '978-0385267748', 'Design', 'Basic Books', 1988, 'D-21'),
  ('BK-10884', 'About Face', 'Alan Cooper', '978-0470084113', 'Design', 'Wiley & Sons, Incorporated, John', 2007, 'D-22'),
  ('BK-10887', 'Marketing Management', 'Philip Kotler', '978-0135561508', 'Business', 'Pearson College Div', 1973, 'E-20'),
  ('BK-10890', 'Good to Great', 'Jim Collins', '978-0066620992', 'Business', 'HarperBusiness', 2001, 'E-21'),
  ('BK-10893', 'The Lean Startup', 'Eric Ries', '978-1524762407', 'Business', 'Portfolio Penguin', 2011, 'E-22'),
  ('BK-10896', 'Principles of Economics', 'N. Gregory Mankiw', '978-0030272547', 'Business', 'South-Western College Pub', 1998, 'E-23'),
  ('BK-10899', 'Rich Dad, Poor Dad', 'Robert T. Kiyosaki', '978-1612681139', 'Business', 'Tian zi gong ye chu ban she', 1997, 'E-24'),
  ('BK-10902', 'Zero to One', 'Peter Thiel', '978-0753555194', 'Business', 'Penguin Random House', 2001, 'E-25'),
  ('BK-10905', 'The 7 Habits of Highly Effective People', 'Stephen R. Covey', '978-0768837339', 'Business', 'Zhong guo qing nian chu ban she', 1989, 'E-26'),
  ('BK-10908', 'Accounting Principles', 'Jerry J. Weygandt', '978-0471579557', 'Business', 'John Wiley and Sons', 1987, 'E-27'),
  ('BK-10911', 'Thinking, Fast and Slow', 'Daniel Kahneman', '978-0385676533', 'Psychology', 'Farrar, Straus & Giroux', 2011, 'F-20'),
  ('BK-10914', 'Psychology', 'David G. Myers', '978-1429203609', 'Psychology', 'Worth Publishers', 1986, 'F-21'),
  ('BK-10917', 'Influence', 'Robert B. Cialdini', '978-0321011473', 'Psychology', 'HarperCollins', 1983, 'F-22'),
  ('BK-10920', 'Man''s Search for Meaning', 'Viktor E. Frankl', '978-0807067994', 'Psychology', 'Beacon Press', 2017, 'F-23'),
  ('BK-10923', 'Abnormal Psychology', 'Ronald J. Comer', '978-0716757924', 'Psychology', 'Freeman', 1992, 'F-24'),
  ('BK-10926', 'Social Psychology', 'David G. Myers', '978-0070913974', 'Psychology', 'McGraw-Hill Ryerson', 1983, 'F-25'),
  ('BK-10929', 'The Man Who Mistook His Wife for a Hat', 'Oliver Sacks', '978-1555041984', 'Psychology', 'HarperCollings', 1980, 'F-26'),
  ('BK-10932', 'Life-Span Development', 'John W. Santrock', '978-1259003066', 'Psychology', 'Mc Graw Hill Education', 1983, 'F-27'),
  ('BK-10935', 'Hotel Operations Management', 'David K. Hayes', '978-0130995988', 'Hospitality Management', 'Pearson/Prentice Hall', 2004, 'G-20'),
  ('BK-10938', 'Kitchen Confidential', 'Anthony Bourdain', '978-0060934910', 'Hospitality Management', 'Thorndike Press', 2000, 'G-21'),
  ('BK-10941', 'Setting the Table', 'Danny Meyer', '978-0060742751', 'Hospitality Management', 'HarperCollins', 2006, 'G-22'),
  ('BK-10944', 'Introduction to Hospitality', 'John R. Walker', '978-1282768826', 'Hospitality Management', 'Pearson', 2002, 'G-23'),
  ('BK-10947', 'The Professional Chef', 'Culinary Institute of America', '978-0471322726', 'Hospitality Management', 'Natl Book Network', 1962, 'G-24'),
  ('BK-10950', 'Salt, Fat, Acid, Heat', 'Samin Nosrat', '978-1782112303', 'Hospitality Management', 'Canongate Books', 2017, 'G-25'),
  ('BK-10953', 'Tourism: Principles, Practices, Philosophies', 'Charles R. Goeldner', '978-0470440605', 'Hospitality Management', 'Wiley & Sons, Incorporated, John', 2003, 'G-26');

-- Copies: every title starts with its copies on the shelf ...
insert into public.copies (book_id, copy_code)
select v.book_id, 'C-' || lpad(n::text, 2, '0')
from (values ('BK-10234', 5), ('BK-10421', 6), ('BK-10567', 3), ('BK-10678', 2),
             ('BK-10712', 4), ('BK-10755', 6), ('BK-10790', 3), ('BK-10812', 4),
             ('BK-10830', 2), ('BK-10833', 3), ('BK-10836', 4), ('BK-10839', 5), ('BK-10842', 2), ('BK-10845', 3), ('BK-10848', 4), ('BK-10851', 5), ('BK-10854', 2), ('BK-10857', 3), ('BK-10860', 4), ('BK-10863', 5), ('BK-10866', 2), ('BK-10869', 3), ('BK-10872', 4), ('BK-10875', 5), ('BK-10878', 2), ('BK-10881', 3), ('BK-10884', 4), ('BK-10887', 5), ('BK-10890', 2), ('BK-10893', 3), ('BK-10896', 4), ('BK-10899', 5), ('BK-10902', 2), ('BK-10905', 3), ('BK-10908', 4), ('BK-10911', 5), ('BK-10914', 2), ('BK-10917', 3), ('BK-10920', 4), ('BK-10923', 5), ('BK-10926', 2), ('BK-10929', 3), ('BK-10932', 4), ('BK-10935', 5), ('BK-10938', 2), ('BK-10941', 3), ('BK-10944', 4), ('BK-10947', 5), ('BK-10950', 2), ('BK-10953', 3)) v(book_id, total)
cross join generate_series(1, v.total) n;
-- ... then the ones out on loan, missing or set aside.
update public.copies set status = 'on_loan'
where (book_id, copy_code) in (('BK-10421', 'C-02'), ('BK-10234', 'C-04'), ('BK-10234', 'C-05'), ('BK-10567', 'C-01'));
update public.copies set status = 'missing'
where (book_id, copy_code) in (('BK-10678', 'C-01'));
update public.copies set status = 'repair'
where (book_id, copy_code) in (('BK-10678', 'C-02'), ('BK-10790', 'C-02'), ('BK-10790', 'C-03'),
                               ('BK-10812', 'C-01'), ('BK-10812', 'C-02'), ('BK-10812', 'C-03'), ('BK-10812', 'C-04'));

-- Loans: four still out, five already returned.
insert into public.loans (tx, student_id, copy_id, borrowed_on, due_on, returned_on, return_condition, damage_notes)
select v.tx, v.student_id, c.id, v.borrowed_on::date, v.due_on::date, v.returned_on::date, v.cond, v.notes
from (values
  ('TX-2026-0451', '202614996', 'BK-10421', 'C-02', '2026-10-19', '2026-11-02', null,         null,      null),
  ('TX-2026-0453', '202614138', 'BK-10234', 'C-04', '2026-11-05', '2026-11-19', null,         null,      null),
  ('TX-2026-0446', '202614148', 'BK-10234', 'C-05', '2026-10-28', '2026-11-25', null,         null,      null),
  ('TX-2026-0457', '202614138', 'BK-10567', 'C-01', '2026-11-02', '2026-11-30', null,         null,      null),
  ('TX-2026-0455', '202614067', 'BK-10712', 'C-01', '2026-10-31', '2026-11-14', '2026-11-14', 'good',    null),
  ('TX-2026-0450', '202614067', 'BK-10790', 'C-01', '2026-10-29', '2026-11-12', '2026-11-12', 'good',    null),
  ('TX-2026-0444', '202614148', 'BK-10790', 'C-02', '2026-10-22', '2026-11-05', '2026-11-05', 'damaged', 'Water damage on several pages'),
  ('TX-2026-0431', '202614016', 'BK-10234', 'C-01', '2026-09-30', '2026-10-14', '2026-10-14', 'good',    null),
  ('TX-2026-0449', '202614148', 'BK-10678', 'C-01', '2026-09-14', '2026-09-28', '2026-09-28', 'missing', null)
) v(tx, student_id, book_id, copy_code, borrowed_on, due_on, returned_on, cond, notes)
join public.copies c on c.book_id = v.book_id and c.copy_code = v.copy_code;

insert into public.obligations (id, student_id, book_id, loan_tx, type, status, due_on, required_action, resolved_on) values
  ('OB-0029', '202614138', 'BK-10567', 'TX-2026-0457', 'Unreturned Book', 'Pending',  '2026-11-30', 'Return the book before the clearance deadline (27 Nov).', null),
  ('OB-0031', '202614996', 'BK-10421', 'TX-2026-0451', 'Overdue Book',    'Pending',  '2026-11-02', 'Return the book; the late return is logged.', null),
  ('OB-0035', '202614148', 'BK-10678', null,           'Missing Book',    'Pending',  '2026-10-12', 'Replace the book or settle its replacement cost at the cashier.', null),
  ('OB-0036', '202614148', 'BK-10790', null,           'Damaged Book',    'Pending',  '2026-11-05', 'Settle the repair cost or replace the copy.', null),
  ('OB-0022', '202614067', 'BK-10712', null,           'Damaged Book',    'Resolved', '2026-10-20', 'Settled on 5 Nov 2026.', '2026-11-05');

-- The one clearance already sent: Jaimeeluz, Cleared (matches the SIS).
insert into public.clearance_sends (student_id, decision, reasons, result, http_code, sent_at) values
  ('202614067', 'Cleared', '{}', 'sent', 200, '2026-11-16 09:42:00+08');

commit;
