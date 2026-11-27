# Connecting the library system to Supabase

Do these in order, in your Supabase project. Nothing here needs the database password.

## 1. Create the tables

SQL Editor → New query → paste all of `01-tables.sql` → **Run**.

## 2. Add the library rules

SQL Editor → New query → paste all of `02-rules.sql` → **Run**.

## 3. Create your staff login

1. Authentication → Users → **Add user** → your email and a password (type it yourself).
2. SQL Editor → run this, with that email:

```sql
insert into public.staff (user_id, full_name, role)
select id, 'Your Name', 'admin' from auth.users where email = 'YOUR-EMAIL-HERE';
```

Repeat for every librarian (use `'librarian'` instead of `'admin'`).

## 4. Allow password-reset links to come back to the site

Authentication → URL Configuration:

- **Site URL**: `https://johnpaulmativo08-design.github.io/mam-conch/`
- **Redirect URLs**: add the same address.

## 5. Connect the website

Project Settings → API. Copy the **Project URL** and the **publishable (anon) key** into `config.js`:

```js
window.LMS_CONFIG = {
  supabaseUrl: 'https://xxxx.supabase.co',
  supabaseKey: 'your-publishable-key'
};
```

Never put the secret/service_role key or the database password in `config.js`. The repository is public.

Leave both values empty to run the demo with sample records instead.

## What stays simulated

Student lookups and clearance sends to Group B's SIS are still simulated until Group B provides their two endpoints. Every send is still logged in the `clearance_sends` table.
