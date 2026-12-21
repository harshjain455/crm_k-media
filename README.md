# K-MEDIA Lead Tracker

A lightweight lead tracker for KMEDIA. It captures WhatsApp enquiries automatically, shares them out at random among BDEs and tracks each lead until it converts.

**Stack:** Next.js 16 (App Router) · Tailwind CSS 4 · Supabase (Auth, Postgres, Realtime) · WhatsApp Business Cloud API
**Defaults:** IST (Asia/Kolkata) timezone · INR currency

---

## What it does

| Area | Details |
|---|---|
| **WhatsApp capture** | Every new customer who messages your business number becomes a lead with their name, number, first message, enquiry time and campaign source. Webhooks are verified with Meta's `X-Hub-Signature-256` signature. |
| **Duplicates** | One lead per phone number, enforced in the database. When an existing customer messages again, the lead keeps its original BDE and only "last WhatsApp msg" is updated. |
| **Random assignment** | Runs in a single database transaction with an advisory lock. It picks from active, available BDEs with the fewest leads today (then over the last 30 days) and breaks ties at random. If no BDE is available, the lead stays **unassigned**, and the admin can click **Auto-assign now** on the dashboard later. |
| **Notifications** | In-app toast and browser notification in real time. Optionally, a WhatsApp template alert goes to the BDE's own phone. |
| **Leads table** | A spreadsheet-style grid where you edit cells inline and changes save automatically. Status dropdowns are colour-coded, there's a WhatsApp chat button on each lead, and overdue follow-ups show in red. |
| **Filters** | BDE, status, service, enquiry date range, and search by name, phone or KM-ID. |
| **Dashboard** | The 9 metrics you asked for, a BDE performance table and a pipeline breakdown. Everything updates live. |
| **Roles** | **Admin** can see and manage everything: reassign leads, add or remove BDEs, export CSV, and change settings. **BDE** sees only their own leads and can update status, remarks, follow-ups, budget, deal value and customer details. These rules are enforced by database row-level security and a trigger, not only by the UI. |

Sidebar: **Dashboard · Leads · Follow-Ups · Team · Settings**

---

## 1. Create the Supabase project (about 5 minutes)

1. Go to [supabase.com](https://supabase.com) → **New project**. Choose the **Mumbai (ap-south-1)** region so the app is fast for an Indian team.
2. Open **SQL Editor** → **New query**, paste the whole of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**. It's safe to run again later.
3. Go to **Authentication → Sign In / Providers → Email**:
   - Keep **Email** enabled.
   - Turn **off** "Allow new users to sign up". Only admins create accounts, from the Team page.
4. Go to **Database → Publications → supabase_realtime** and confirm `leads` is switched on. The schema does this for you, so this is just a check.
5. Go to **Project Settings → API Keys** and copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` / publishable key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` / secret key → `SUPABASE_SERVICE_ROLE_KEY` (**keep this secret**)

## 2. Run it locally (optional)

```bash
npm install
cp .env.example .env.local      # then fill in the values
npm run create-admin -- "Your Name" you@kmedia.in "A-Strong-Password"
npm run dev                      # http://localhost:3000
```

Sign in as the admin, open **Team** and add your two BDEs. Use **+ Add team member** for each, give them a login email and password, and add their WhatsApp number if you want WhatsApp alerts.

## 3. Deploy to Vercel (recommended)

1. Push this folder to a **private** GitHub repository.
2. In [vercel.com](https://vercel.com) → **Add New → Project**, import the repo. Vercel detects Next.js on its own.
3. Under **Environment Variables**, add every variable from `.env.example` (Supabase and WhatsApp).
4. Click **Deploy**. Your app will be at `https://<project>.vercel.app`, and you can add a custom domain such as `leads.kmedia.in` under **Settings → Domains**.
5. If you haven't created the admin yet, run `npm run create-admin` locally with the production keys in `.env.local`.
6. In Supabase → **Authentication → URL Configuration**, set **Site URL** to your live domain.

> Other hosts (Netlify, Railway, a VPS with `npm run build && npm start`) work too. The webhook needs a public HTTPS URL.

---

## 4. Connect the WhatsApp Business Cloud API

### 4.1 One-time Meta setup

1. Go to [developers.facebook.com](https://developers.facebook.com) → **My Apps → Create App**. Choose **Other → Business**, then link it to your Meta Business Portfolio.
2. In the app dashboard, add the **WhatsApp** product.
3. Go to **WhatsApp → API Setup**:
   - Add your **business phone number** and verify it by SMS or a call. The number can't be active in the WhatsApp or WhatsApp Business **app** at the same time. Migrate it, or use a new number.
   - Copy the **Phone number ID** → `WHATSAPP_PHONE_NUMBER_ID`.
4. Go to **App settings → Basic** and copy the **App secret** → `WHATSAPP_APP_SECRET`.
5. Create a **permanent access token**. The temporary token on the API Setup page expires in 24 hours.
   - In [business.facebook.com](https://business.facebook.com), go to **Settings → Users → System users → Add**. Create an Admin system user.
   - Click **Assign assets**, select your app and your WhatsApp account, and give them full control.
   - Click **Generate token**, choose your app, and tick `whatsapp_business_messaging` and `whatsapp_business_management`. Set expiry to **Never**.
   - Save it as `WHATSAPP_ACCESS_TOKEN`.
6. Pick any long random string for `WHATSAPP_VERIFY_TOKEN`, for example from `openssl rand -hex 24`.
7. Add the four values (and `WHATSAPP_GRAPH_VERSION=v26.0`) to Vercel, then **Redeploy** so they take effect.

### 4.2 Register the webhook

1. In the Meta app, go to **WhatsApp → Configuration → Webhook → Edit**:
   - **Callback URL:** `https://YOUR-DOMAIN/api/whatsapp/webhook`. The exact URL, with a Copy button, is on the app's **Settings** page.
   - **Verify token:** the same value as `WHATSAPP_VERIFY_TOKEN`.
   - Click **Verify and save**. The app answers Meta's challenge automatically.
2. Under **Webhook fields**, click **Subscribe** next to **`messages`**.
3. Make sure the app is in **Live** mode (App dashboard → Publish). In Development mode, Meta only delivers webhooks for test numbers.
4. Subscribe the app to your WhatsApp Business Account. This normally happens when you link the number. If messages don't arrive, run this once:

   ```bash
   curl -X POST "https://graph.facebook.com/v26.0/<WABA_ID>/subscribed_apps" \
     -H "Authorization: Bearer <WHATSAPP_ACCESS_TOKEN>"
   ```

### 4.3 Test it

Send "Hi" to your business number from a personal WhatsApp. Within a second or two:
- the lead appears on **Leads** (live, without a page refresh),
- it is assigned to one of the BDEs,
- that BDE gets an in-app alert.

The **Settings** page shows green or red dots for each WhatsApp variable, so you can see straight away if one is missing.

### 4.4 Campaign source tracking

The app fills in **Lead Source** and **Campaign** automatically:

| How the customer arrived | Lead Source | Campaign |
|---|---|---|
| Click-to-WhatsApp ad (Facebook or Instagram) | `WhatsApp Ad` | The ad headline, or the ad ID |
| A `wa.me` link with a tag in the pre-filled text, e.g. `https://wa.me/91XXXXXXXXXX?text=Hi%20KMEDIA%20%5Bsrc%3A%20Website%5D` → "Hi KMEDIA [src: Website]" | `WhatsApp` | `Website` |
| Any other message | `WhatsApp` | — |

Use a different `[src: …]` tag on each link (website, Instagram bio, Google Ads) to see which channel each lead came from.

### 4.5 Optional: WhatsApp alerts to BDEs

In-app alerts always work. If you also want each BDE to get a WhatsApp message when a lead is assigned to them:

1. In **WhatsApp Manager → Message templates → Create template**:
   - Category: **Utility**. Name: `new_lead_alert`. Language: **English** (`en`).
   - Body, for example:
     `Hi {{1}}, a new lead has been assigned to you: {{2}}. Customer WhatsApp: {{3}}. Please follow up promptly.`
   - Submit it and wait for approval, which usually takes minutes.
2. In the app, open **Team** and add each BDE's WhatsApp number.
3. In **Settings**, turn on **WhatsApp alert to BDE**. Check that the template name and language match, then click **Send test alert to me**. Add your own number on the Team page first.

> Each template message is billed by Meta as a utility conversation. A BDE's number must be different from the business number.

---

## Your logo

Replace `public/logo.svg` and `app/icon.svg` (the browser tab icon) with your K-MEDIA logo, keeping the same file names. To use a PNG instead, add `public/logo.png` and change `LOGO_SRC` in `components/icons.tsx`.

## Day-to-day use

- **Removing a BDE** (Team → Remove) blocks their login and stops new assignments. Their existing leads stay with them, and you can reassign them from Leads using the BDE filter. **Restore** brings them back.
- **Unavailable** (Team → click the "Available" badge) keeps the BDE able to log in, but they won't get new leads. Use it for leave or a full pipeline.
- **Reassigning:** admins change the **Assigned BDE** cell on any lead, and the new BDE is notified.
- **Last Contacted** is set automatically whenever a lead's status moves on from *New Lead*. It can also be edited, or set with **Now**.
- **Pending Follow-Ups** counts open leads with a follow-up date. Anything past its time is **overdue** and shows in red.
- **Export CSV** (admin) exports exactly what the current filters show.

## Security notes

- The webhook rejects any request without a valid Meta signature.
- The service-role key is used only on the server: in the webhook, for creating staff accounts, and for sending alerts.
- Row-level security means a BDE's browser can never read or change other BDEs' leads, even through the API directly.
- BDEs cannot change who a lead is assigned to, its phone number or its source. A database trigger blocks it.
- CSV exports are protected against spreadsheet formula injection.

## Project structure

```
app/
  (app)/dashboard, leads, follow-ups, team, settings   ← pages
  api/whatsapp/webhook/route.ts                        ← Meta webhook (GET verify, POST capture)
  api/leads/export/route.ts                            ← CSV export (admin)
  actions.ts                                           ← server actions (reassign, team, settings)
  login/
components/                                            ← table, sidebar, dialogs, realtime notifier
lib/                                                   ← Supabase clients, formatting (IST/INR), WhatsApp helpers
proxy.ts                                               ← auth guard (Next 16 "proxy", formerly middleware)
supabase/schema.sql                                    ← tables, RLS, assignment functions, realtime
scripts/create-admin.mjs                               ← creates the first admin
```
