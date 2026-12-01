# WorkSphere Form Builder

The Form Builder from the WorkSphere HRMS, as a small app of its own. Design a form on a pan-and-zoom canvas, then use it to list, add, edit and delete records. Next.js 14 (App Router, JavaScript), Ant Design 5, Supabase (Google sign-in), deployable on the Vercel free tier.

## What it does

- **Forms** (`/`): every form definition, with field count, last update, Edit and Open table.
- **Form Builder** (`/forms/new`, `/forms/[id]`): field palette on the left, dotted canvas with minimap and zoom in the middle, properties panel on the right, undo and redo, sections, preview, keyboard shortcuts. Saves the same JSON the HRMS stores in its `forms` table, and creates the table for a new form.
- **Table** (`/t/[table]`): any table that has a form. Search, pagination, open a row to edit it, delete with confirmation (soft delete, the row stays with `is_deleted = true`).
- **Record form** (`/t/[table]/new`, `/t/[table]/[id]`): built from the form definition for text, long text, number, date, date and time, checkbox, dropdown and reference fields. Any other field type shows as a disabled box with the type name.
- Light, Dark and System themes (profile menu). Signed-out visitors go to `/login`. Any Google account can sign in and edit everything.

## Screenshots to add

Put images in `docs/screenshots/` and link them here.

1. `login.png` Sign-in page
2. `forms.png` Forms list
3. `builder.png` Form Builder, nothing selected
4. `builder-field.png` Form Builder, a field selected
5. `table.png` Table with search and pagination
6. `record.png` Record form
7. `dark.png` Dark theme

## Open demo database (read this first)

This app is a portfolio demo. Its Supabase project is **intentionally open**: row-level security is off, the public (publishable) key can read, change and delete every table, and any Google account can sign in. Never put real data in it, and never run the open-access script on the HRMS project.

## Setup

```bash
npm install
cp .env.example .env.local     # then fill in the values
npm run dev                    # http://localhost:3000
```

`.env.local` (git-ignored):

```
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
NEXT_PUBLIC_DEMO_ORG_ID=            # optional
```

Only the URL and the publishable key are used. Never put a secret or service key in this app.

### Supabase

1. In the SQL editor of the demo project, run in this order:
   1. `HRMS/app/supabase/combined-schema.sql`
   2. `HRMS/app/supabase/portfolio-open-access.sql` (turns RLS off, grants full table rights to the browser roles, removes the invite-only sign-up guard, adds `create_open_object_table` and `open_all_tables`)
2. Authentication, Providers: turn on **Google** (client ID and secret from Google Cloud).
3. Authentication, URL Configuration:
   - Site URL: your Vercel URL (or `http://localhost:3000` while developing)
   - Redirect URLs: add `http://localhost:3000/auth/callback` and `https://<your-app>.vercel.app/auth/callback`
4. In Google Cloud, the OAuth client's authorised redirect URI is the Supabase one: `https://<project-ref>.supabase.co/auth/v1/callback`.

No `users` row, role or organisation is needed. `org_id` is nullable on the form and object tables, so `NEXT_PUBLIC_DEMO_ORG_ID` is optional: when set it is written to new records, otherwise `org_id` stays null. The app never filters by organisation.

### Tables and columns the app uses

- `forms`: `id`, `table_name`, `data`, `is_deleted`, `updated_at`, `created_by*`, `updated_by*`, `org_id` (null: forms are shared)
- every table that has a form: `id`, `org_id`, `data` (jsonb), `is_deleted`, `created_at`, `created_by`, `created_by_name`, `updated_by`, `updated_by_name`, plus the promoted columns listed in `src/lib/objectSchema.js`

Creating a new form also creates its table, by calling `rpc('create_open_object_table', { p_name, p_label })` (an existing table is not an error).

## Deploy to Vercel

1. Push this folder to a Git repository and import it in Vercel (framework: Next.js, no settings to change).
2. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (and optionally `NEXT_PUBLIC_DEMO_ORG_ID`) in Project Settings, Environment Variables.
3. Deploy, then add `https://<your-app>.vercel.app/auth/callback` to the Supabase redirect URLs.

## Scripts

- `npm run dev`, `npm run build`, `npm start`
- `npm run check:colors` fails if a colour value is written anywhere but `src/shared/theme/tokens.js`.

## Design system

Copied and trimmed from the HRMS. Every colour, size and motion value is in `src/shared/theme/tokens.js`; screens use only `var(--ee-*)` and the `.ws-*` type classes. The CSS variables are generated from the tokens in `src/app/layout.js`. Icons are Hugeicons (`src/shared/icons/index.jsx`). Fonts: Plus Jakarta Sans for headings, Inter for the interface, JetBrains Mono for keys.

## Left out

- The HRMS backend: roles and permissions pickers (role limits are plain text lists), permission checks, row-level security, approval flows, scripts that run on save, history log, auto-numbering, unique-value checks.
- Record form widgets beyond the common types: file upload, multi-select, cascading, slabs, code editor and the other advanced types.
- Related lists, bulk upload, reports, exports.
- Creating users or organisations.
- The Monaco code editor: the form scripts open in a plain text area.
