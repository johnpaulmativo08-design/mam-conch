-- =====================================================================
-- Sinag University Library — database setup, step 2 of 3: library rules
--
-- How to run: after 01-tables.sql. Supabase → SQL Editor → New query →
-- paste this whole file → Run. One transaction: it applies fully or not at all.
--
-- What it does, in plain language:
--   * Moves every change into checked database functions, so the rules hold
--     even if someone bypasses the website:
--       borrow_books        – up to 3 books at once; blocks students who are
--                             not enrolled, have an overdue book, have an
--                             unsettled missing/damaged item, or would go over
--                             3 loans; one copy per title; picks a copy that
--                             is on the shelf; due date = today + 14 days.
--       return_loan         – records the condition (good, damaged with notes,
--                             missing), puts the copy back / aside / marks it
--                             missing, closes the loan's open obligations and
--                             creates a Damaged or Missing obligation.
--       resolve_obligation  – marks an obligation settled (returns the book
--                             first if it is still out).
--       save_book           – adds or edits a title and its number of copies.
--       set_book_archived   – archives or restores a title (not while on loan).
--       library_clearance   – Cleared / Not Cleared, with the reasons.
--       record_clearance_send – logs each send to the SIS (sent, failed, rejected).
--       upsert_borrower     – stores student details received from the SIS.
--   * Takes away direct insert/update on the tables from the website: from now
--     on, staff can still read everything, but every change goes through the
--     functions above. Every function first checks that the caller is staff.
-- =====================================================================
begin;

-- Numbering for new records, continuing after the sample data.
create sequence public.tx_seq   start 459;
create sequence public.ob_seq   start 41;
create sequence public.book_seq start 10960;

-- ---------- helpers ----------

create or replace function private.require_staff()
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.staff where user_id = (select auth.uid())) then
    raise exception 'Only library staff can do this.' using errcode = '42501';
  end if;
end $$;
revoke all on function private.require_staff() from public;

-- ---------- clearance ----------

create or replace function public.library_clearance(p_student_id text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_reasons text[];
begin
  perform private.require_staff();
  select coalesce(array_agg(distinct k order by k), '{}') into v_reasons from (
    select o.type as k from public.obligations o
     where o.student_id = p_student_id and o.status = 'Pending'
    union all
    select case when l.due_on < current_date then 'Overdue Book' else 'Unreturned Book' end
      from public.loans l
     where l.student_id = p_student_id and l.returned_on is null
       and not exists (select 1 from public.obligations o
                        where o.loan_tx = l.tx and o.status = 'Pending')
  ) r;
  return jsonb_build_object(
    'student_id', p_student_id,
    'decision', case when cardinality(v_reasons) = 0 then 'Cleared' else 'Not Cleared' end,
    'reasons', to_jsonb(v_reasons));
end $$;

-- ---------- borrowing ----------

create or replace function public.borrow_books(p_student_id text, p_book_ids text[])
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_student public.borrowers;
  v_open    int;
  v_book    public.books;
  v_copy    public.copies;
  v_tx      text;
  v_due     date := current_date + 14;
  v_out     jsonb := '[]';
  v_id      text;
begin
  perform private.require_staff();
  if p_book_ids is null or cardinality(p_book_ids) = 0 then
    raise exception 'Choose at least one book.';
  end if;
  if cardinality(p_book_ids) <> (select count(distinct x) from unnest(p_book_ids) x) then
    raise exception 'The same title was added twice. One copy per title.';
  end if;

  select * into v_student from public.borrowers where student_id = p_student_id for update;
  if not found then raise exception 'Student % was not found.', p_student_id; end if;
  if v_student.enrollment_status <> 'Enrolled' then
    raise exception '% is not enrolled and cannot borrow.', v_student.full_name;
  end if;
  if exists (select 1 from public.loans where student_id = p_student_id and returned_on is null and due_on < current_date) then
    raise exception '% has an overdue book. Return it first.', v_student.full_name;
  end if;
  if exists (select 1 from public.obligations where student_id = p_student_id and status = 'Pending' and loan_tx is null) then
    raise exception '% has an unsettled missing or damaged item.', v_student.full_name;
  end if;
  select count(*) into v_open from public.loans where student_id = p_student_id and returned_on is null;
  if v_open + cardinality(p_book_ids) > 3 then
    raise exception '% can borrow % more book(s); the limit is 3.', v_student.full_name, greatest(0, 3 - v_open);
  end if;

  foreach v_id in array p_book_ids loop
    select * into v_book from public.books where id = v_id;
    if not found then raise exception 'Book % was not found.', v_id; end if;
    if v_book.archived_at is not null then raise exception '% is archived and cannot be borrowed.', v_book.title; end if;
    if exists (select 1 from public.loans l join public.copies c on c.id = l.copy_id
                where l.student_id = p_student_id and l.returned_on is null and c.book_id = v_id) then
      raise exception '% already has a copy of %.', v_student.full_name, v_book.title;
    end if;
    select * into v_copy from public.copies
     where book_id = v_id and status = 'on_shelf'
     order by copy_code limit 1 for update skip locked;
    if not found then raise exception 'No copies of % are on the shelf.', v_book.title; end if;

    v_tx := 'TX-' || to_char(current_date, 'YYYY') || '-' || lpad(nextval('public.tx_seq')::text, 4, '0');
    insert into public.loans (tx, student_id, copy_id, borrowed_on, due_on, processed_by)
    values (v_tx, p_student_id, v_copy.id, current_date, v_due, (select auth.uid()));
    update public.copies set status = 'on_loan' where id = v_copy.id;
    v_out := v_out || jsonb_build_object('tx', v_tx, 'book_id', v_id, 'copy_code', v_copy.copy_code, 'due_on', v_due);
  end loop;
  return v_out;
end $$;

-- ---------- returning ----------

create or replace function public.return_loan(p_tx text, p_condition text, p_notes text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_loan     public.loans;
  v_copy     public.copies;
  v_resolved text[];
  v_new      text;
begin
  perform private.require_staff();
  if p_condition not in ('good', 'damaged', 'missing') then
    raise exception 'Choose the condition: good, damaged or missing.';
  end if;
  if p_condition = 'damaged' and coalesce(trim(p_notes), '') = '' then
    raise exception 'Describe the damage before recording a damaged return.';
  end if;

  select * into v_loan from public.loans where tx = p_tx for update;
  if not found then raise exception 'Loan % was not found.', p_tx; end if;
  if v_loan.returned_on is not null then raise exception 'Loan % was already returned.', p_tx; end if;
  select * into v_copy from public.copies where id = v_loan.copy_id for update;

  update public.loans
     set returned_on = current_date, return_condition = p_condition,
         damage_notes = nullif(trim(p_notes), ''), processed_by = (select auth.uid())
   where tx = p_tx;
  update public.copies
     set status = case p_condition when 'good' then 'on_shelf' when 'damaged' then 'repair' else 'missing' end
   where id = v_copy.id;

  with r as (
    update public.obligations
       set status = 'Resolved', resolved_on = current_date, resolved_by = (select auth.uid()),
           required_action = 'Book returned on ' || to_char(current_date, 'FMDD Mon YYYY') || '.'
     where loan_tx = p_tx and status = 'Pending'
    returning id)
  select coalesce(array_agg(id), '{}') into v_resolved from r;

  if p_condition <> 'good' then
    v_new := 'OB-' || lpad(nextval('public.ob_seq')::text, 4, '0');
    insert into public.obligations (id, student_id, book_id, type, due_on, required_action)
    values (v_new, v_loan.student_id, v_copy.book_id,
            case p_condition when 'damaged' then 'Damaged Book' else 'Missing Book' end,
            current_date,
            case p_condition when 'damaged' then 'Settle the repair cost or replace the copy. Notes: ' || trim(p_notes)
                             else 'Replace the book or settle its replacement cost at the cashier.' end);
  end if;

  return jsonb_build_object('tx', p_tx, 'student_id', v_loan.student_id, 'book_id', v_copy.book_id,
    'copy_code', v_copy.copy_code, 'condition', p_condition,
    'late_days', greatest(0, current_date - v_loan.due_on),
    'resolved', to_jsonb(v_resolved), 'new_obligation', v_new);
end $$;

-- ---------- obligations ----------

create or replace function public.resolve_obligation(p_id text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_ob public.obligations;
begin
  perform private.require_staff();
  select * into v_ob from public.obligations where id = p_id for update;
  if not found then raise exception 'Obligation % was not found.', p_id; end if;
  if v_ob.status <> 'Pending' then raise exception 'Obligation % is already resolved.', p_id; end if;
  -- An obligation tied to a book still out: settling it means the book came back in good condition.
  if v_ob.loan_tx is not null and exists (select 1 from public.loans where tx = v_ob.loan_tx and returned_on is null) then
    perform public.return_loan(v_ob.loan_tx, 'good');   -- also resolves this obligation
  else
    update public.obligations
       set status = 'Resolved', resolved_on = current_date, resolved_by = (select auth.uid()),
           required_action = 'Settled on ' || to_char(current_date, 'FMDD Mon YYYY') || '.'
     where id = p_id;
  end if;
end $$;

-- ---------- books ----------

create or replace function public.save_book(
  p_id text, p_title text, p_author text, p_isbn text, p_subject text,
  p_publisher text, p_pub_year int, p_shelf text, p_description text, p_total int)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_id     text := nullif(trim(p_id), '');
  v_have   int;
  v_shelf  int;
  v_next   int;
begin
  perform private.require_staff();
  if coalesce(trim(p_title), '') = '' or coalesce(trim(p_author), '') = '' or coalesce(trim(p_isbn), '') = ''
     or coalesce(trim(p_subject), '') = '' or coalesce(trim(p_shelf), '') = '' then
    raise exception 'Title, author, ISBN, subject and shelf are required.';
  end if;
  if p_total is null or p_total < 1 then raise exception 'Enter a whole number of copies (1 or more).'; end if;
  if exists (select 1 from public.books where isbn = trim(p_isbn) and id is distinct from v_id) then
    raise exception 'This ISBN is already in the catalog.';
  end if;

  if v_id is null then
    v_id := 'BK-' || lpad(nextval('public.book_seq')::text, 5, '0');
    insert into public.books (id, title, author, isbn, subject, publisher, pub_year, shelf, description)
    values (v_id, trim(p_title), trim(p_author), trim(p_isbn), trim(p_subject),
            nullif(trim(p_publisher), ''), p_pub_year, trim(p_shelf), nullif(trim(p_description), ''));
  else
    update public.books
       set title = trim(p_title), author = trim(p_author), isbn = trim(p_isbn), subject = trim(p_subject),
           publisher = nullif(trim(p_publisher), ''), pub_year = p_pub_year, shelf = trim(p_shelf),
           description = nullif(trim(p_description), ''), updated_at = now()
     where id = v_id;
    if not found then raise exception 'Book % was not found.', v_id; end if;
  end if;

  -- Match the number of copies in use (withdrawn copies do not count).
  select count(*) filter (where status <> 'withdrawn'), count(*) filter (where status = 'on_shelf')
    into v_have, v_shelf from public.copies where book_id = v_id;
  if p_total > v_have then
    select coalesce(max(substring(copy_code from 3)::int), 0) into v_next from public.copies where book_id = v_id;
    insert into public.copies (book_id, copy_code)
    select v_id, 'C-' || lpad((v_next + n)::text, 2, '0') from generate_series(1, p_total - v_have) n;
  elsif p_total < v_have then
    if v_have - p_total > v_shelf then
      raise exception 'At least % copies are on loan or out of circulation.', v_have - v_shelf;
    end if;
    update public.copies set status = 'withdrawn'
     where id in (select id from public.copies where book_id = v_id and status = 'on_shelf'
                  order by copy_code desc limit v_have - p_total);
  end if;
  return v_id;
end $$;

create or replace function public.set_book_archived(p_id text, p_archived boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare v_out int;
begin
  perform private.require_staff();
  if p_archived then
    select count(*) into v_out from public.loans l join public.copies c on c.id = l.copy_id
     where c.book_id = p_id and l.returned_on is null;
    if v_out > 0 then raise exception '% copies are on loan. Return them first.', v_out; end if;
    update public.books set archived_at = now(), updated_at = now() where id = p_id;
  else
    update public.books set archived_at = null, updated_at = now() where id = p_id;
  end if;
  if not found then raise exception 'Book % was not found.', p_id; end if;
end $$;

-- ---------- SIS ----------

create or replace function public.record_clearance_send(p_student_id text, p_result text, p_http_code int)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_c jsonb; v_at timestamptz;
begin
  perform private.require_staff();
  if p_result not in ('sent', 'failed', 'rejected') then raise exception 'Unknown result %.', p_result; end if;
  v_c := public.library_clearance(p_student_id);
  insert into public.clearance_sends (student_id, decision, reasons, result, http_code, sent_by)
  values (p_student_id, v_c->>'decision', array(select jsonb_array_elements_text(v_c->'reasons')),
          p_result, p_http_code, (select auth.uid()))
  returning sent_at into v_at;
  return v_c || jsonb_build_object('result', p_result, 'sent_at', v_at);
end $$;

create or replace function public.upsert_borrower(p_student_id text, p_full_name text, p_course text,
  p_year_level text, p_enrollment_status text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_staff();
  insert into public.borrowers (student_id, full_name, course, year_level, enrollment_status, synced_at)
  values (p_student_id, p_full_name, p_course, p_year_level, p_enrollment_status, now())
  on conflict (student_id) do update
     set full_name = excluded.full_name, course = excluded.course, year_level = excluded.year_level,
         enrollment_status = excluded.enrollment_status, synced_at = now();
end $$;

-- ---------- permissions: changes only through the functions ----------

revoke insert, update on public.borrowers, public.books, public.copies, public.loans,
                         public.obligations, public.clearance_sends from authenticated;

do $$
declare f text;
begin
  foreach f in array array[
    'public.library_clearance(text)',
    'public.borrow_books(text, text[])',
    'public.return_loan(text, text, text)',
    'public.resolve_obligation(text)',
    'public.save_book(text, text, text, text, text, text, int, text, text, int)',
    'public.set_book_archived(text, boolean)',
    'public.record_clearance_send(text, text, int)',
    'public.upsert_borrower(text, text, text, text, text)'] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

commit;
