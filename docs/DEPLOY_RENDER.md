# CLOSR on the web — deploying to Render

The same codebase that builds your iPhone/Android apps also compiles to a
real website. Same database, same logins, same three roles — a business can
sign up and start swiping from a browser link before your store apps are
even approved. This is the fastest way to get CLOSR in front of people.

Render's free **Static Site** tier is all you need (the app talks straight
to Supabase, so there's no server of ours to run — that's why you don't
need a paid "Web Service" instance, though this same repo works there too).

## One-time: put the code on GitHub (~10 min)

Render deploys from a Git repo.

1. Create a free account at https://github.com if you don't have one.
2. Create a new **private** repository called `closr`.
3. From this project folder:

   ```bash
   git init
   git add .
   git commit -m "CLOSR v1"
   git remote add origin https://github.com/YOUR-USERNAME/closr.git
   git push -u origin main
   ```

   (The included `.gitignore` already keeps `node_modules`, `.env`, and
   build output out of the repo — your secret-ish keys never get uploaded.)

## Deploy (~5 min)

1. Sign up at https://render.com (free) → **New +** → **Blueprint**.
2. Connect your GitHub and pick the `closr` repo. Render reads the
   `render.yaml` in this project and sets everything up.
3. When prompted for environment variables, paste the same two values
   from your `.env` file:
   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
4. Click deploy. A few minutes later you'll have a live URL like
   `https://closr.onrender.com`.

Prefer clicking over blueprints? **New + → Static Site**, pick the repo, set
Build Command to `npm ci && npx expo export --platform web`, Publish
Directory to `dist`, add the two env vars, and add a Rewrite rule
`/* → /index.html`. Same result.

## After it's live — 2 required Supabase settings

In Supabase → **Authentication → URL Configuration**:
- Set **Site URL** to your Render URL (e.g. `https://closr.onrender.com`)
- Add it to **Redirect URLs** too

This makes email-confirmation links land on your live site.

## Updating the site

Push to GitHub → Render rebuilds and redeploys automatically:

```bash
git add . && git commit -m "update" && git push
```

## Custom domain

Render → your site → Settings → Custom Domains. Point `app.yourdomain.com`
at it (Render shows you the exact DNS record) — free SSL included.

## Notes

- Web build was tested: `npx expo export --platform web` produces `dist/`
  and the app renders and runs in a browser (see `test-web.js`).
- The swipe deck works with mouse-drag on desktop and touch on mobile
  browsers; the ✕ / ♥ buttons always work.
- Alerts use the browser's native dialog on web (`src/lib/notify.ts`).
- The phone apps and the website share one database — a match made on the
  web shows up in the iOS app instantly. Publishing to the app stores
  (docs/PUBLISHING.md) is unchanged and can happen whenever you're ready.
