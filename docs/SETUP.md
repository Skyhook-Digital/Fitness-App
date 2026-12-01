# Accounts and purchases: what to set up

The app is built ready for these. Until they exist, sign-in and Premium run in preview mode on the phone.

## 1. Supabase (accounts), free tier is fine
1. Create a project at supabase.com (name: iron-log).
2. Project Settings > API: copy the Project URL and anon key into `.env` (see `.env.example`).
3. Authentication > URL Configuration: add `ironlog://auth-callback` to Redirect URLs.
4. Authentication > Providers: turn on Email, Google and Apple (keys from steps 2 and 3 below).
5. Deploy the delete-account function: `supabase functions deploy delete-account`.

## 2. Google sign-in
1. Google Cloud Console > APIs & Services > Credentials > Create OAuth client ID, type "Web application".
2. Authorized redirect URI: `https://YOUR-PROJECT.supabase.co/auth/v1/callback`.
3. Paste the client ID and secret into Supabase > Providers > Google.

## 3. Apple sign-in (needs the Apple Developer Program, $99/year)
1. Certificates, IDs & Profiles > Identifiers: App ID `com.skyhook.ironlog` with Sign in with Apple on.
2. Create a Services ID and a Sign in with Apple key (.p8) for the Android/web flow.
3. In Supabase > Providers > Apple, add `com.skyhook.ironlog` and the Services ID as client IDs, plus the key.

## 4. Store purchases (later, before launch)
- App Store Connect and Google Play Console: create the Basic one-time product and the Premium monthly
  and annual subscriptions (`ironlog_premium_monthly`, `ironlog_premium_annual`).
- RevenueCat account to connect both stores; wire it into `src/lib/purchases.ts`.
- Prices in `src/lib/purchases.ts` are placeholders: $4.99 Basic, $9.99/month, $59.99/year.

## 5. Creator codes and creator spaces
- Every creator gets the same discount (CREATOR_DISCOUNT in src/lib/creators.ts, now 20%) and is tagged by discipline: powerlifting, bodybuilding, strongman, Olympic lifting or home gym. Each gets a code (like FORGE) and their own page: their colour, bio, programs, videos and code.
- The two creators in the app now are made-up samples. Real ones will live in a Supabase `creators`
  table so you can add a creator or change their page without shipping an app update.
- The discount itself has to go through the stores: App Store Connect "offer codes" and Google Play
  "promo codes" (or RevenueCat offerings). The app records which creator's code was used, so you
  can see who brought in each subscriber and pay creators a cut.
- Next step when you're ready: a simple creator dashboard (sign-ups and earnings per code) and a
  form where creators set up their own page.
