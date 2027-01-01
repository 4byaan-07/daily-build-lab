# Recall Garden — Supabase setup (Google login + cross-device sync)

Abyaan, ye steps sirf **ek dafa** karne hain. Uske baad har user Google se
login karega, uske notes/decks/XP usi ke account mein rahenge, aur dusre
phone/PC par bhi wahi data milega. **Guest mode hamesha free/offline
chalega** — login lazmi nahi.

> ⚠️ **Sab se important rule:** Mujhe sirf **Project URL** aur **anon public
> key** dena hai — ye dono public hain, safe hain. **`service_role` key,
> database password, ya apna Google password KABHI kisi ko mat dena** —
> mujhe bhi nahi. Service-role key se pura database khul jata hai.

---

## Step 1 — Free Supabase project banao (5 min)

1. https://supabase.com par jao → **Start your project** → GitHub ya email se sign up (free).
2. **New project** → naam: `recall-garden` → ek strong **database password** banao aur apne paas save kar lo (mujhe mat bhejna) → region qareeb wala (Singapore) → **Create new project**.
3. Project banne mein 1–2 minute lagte hain.

## Step 2 — Database tables banao (2 min)

1. Left sidebar → **SQL Editor** → **New query**.
2. Is folder ki file `supabase/schema.sql` ka pura text copy karke paste karo.
3. **Run** dabao. "Success" aana chahiye.
4. Ye 3 tables banata hai — `profiles`, `decks` (notes/MCQs), `progress`
   (XP/streak/mastery) — aur **Row Level Security** on karta hai, matlab
   har user sirf **apni** rows parh/likh sakta hai (`auth.uid() = user_id`).
   Koi dusra user tumhare notes nahi dekh sakta.

## Step 3 — Google login on karo (10 min, thora lamba hai)

Google login ke liye Google Cloud se ek OAuth client chahiye hota hai:

1. https://console.cloud.google.com → naya project banao (naam: `Recall Garden`).
2. **APIs & Services → OAuth consent screen** → External → app naam
   `Recall Garden`, apna email dalo → Save. (Testing mode mein apna Gmail
   "test users" mein add kar lena; baad mein Publish kar sakte ho.)
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**
   → type **Web application** → naam `Recall Garden Web`.
4. **Authorized redirect URIs** mein ye dalo (Supabase tumhe exact URL
   Step 5 mein dikhayega, format ye hota hai):
   `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback`
5. Create → **Client ID** aur **Client secret** milega. Client secret
   sirf Supabase dashboard mein dalna hai (Step 5), mujhe/chat mein nahi.

## Step 4 — Redirect URLs set karo (2 min)

Supabase Dashboard → **Authentication → URL Configuration**:

- **Site URL:** `https://recallgarden.vercel.app`
- **Redirect URLs** mein add karo:
  - `https://recallgarden.vercel.app`
  - `http://localhost:8000` (PC par local testing ke liye)
  - Note: sirf file double-click karke (`file://`) Google login nahi
    chalega — browser redirect rok deta hai. Guest mode file par bhi
    full chalega. Login test live site ya localhost par hoga.

## Step 5 — Google provider Supabase mein on karo (2 min)

1. Supabase Dashboard → **Authentication → Providers → Google** → Enable.
2. Step 3 wala **Client ID** + **Client secret** paste karo → Save.
3. Wahi screen tumhe callback URL dikhayegi — confirm kar lo ke wahi URL
   Google Cloud ke Authorized redirect URIs mein dala hai (Step 3.4).

## Step 6 — URL + anon key Muse ko do (1 min)

1. Supabase Dashboard → **Project Settings → API**.
2. Copy karo:
   - **Project URL** — `https://xxxx.supabase.co` jaisa
   - **anon / public key** — lambi si key, `eyJ...` se shuru hoti hai
3. Ye dono mujhe bhej do. Main `index.html` ke top par
   `SUPABASE_URL` / `SUPABASE_ANON_KEY` mein laga dunga (public config hai,
   RLS isay protect karta hai), phir tumhari approval se push + live karenge.
4. ❌ **`service_role` key mat bhejna. Database password mat bhejna.**

---

## Phir kya hoga

- **Guest:** bina login khelo, data sirf usi browser mein, alag namespace mein.
- **Google login:** notes/decks/XP/mastery Supabase mein sync; dusre
  device par login karte hi wahi data. Offline changes queue mein rehte
  hain, online hotay hi sync ho jate hain. Account sheet mein status
  dikhega: Guest / Syncing… / Synced ✓ / Offline.
- **Merge rule (data loss nahi):** decks dono taraf se union (duplicate
  content-hash se pehchana jata hai), XP/streak/mastery hamesha zyada
  wala (max), settings latest wali. Offline delete kiya deck wapas nahi aata.
- **Duplicate notes:** dobara add karne par message aayega
  "These notes are already added" + Replace option.
- **Delete:** saved deck card ko **long-press** karo (ya 🗑 button) →
  confirm → device + cloud dono se delete.

## Free tier ki honest limits

- Supabase free: ~500 MB database, 50,000 monthly active users auth,
  5 GB bandwidth — is game ke liye bohat zyada hai.
- Free project **~1 hafta bilkul inactive** rahe to pause ho sakta hai;
  dashboard se ek click mein resume ho jata hai (data delete nahi hota).
- Google OAuth consent screen "Testing" mode mein sirf test users login
  kar sakte hain; sab ke liye Publish karna hoga (free hai, review
  sensitive scopes par hi lagta hai — hum sirf basic profile/email lete hain).

## Live sync kab verify hoga?

Code, merge logic aur RLS schema ready + unit-tested hain (fake Supabase
responses ke saath). **Asli live sync tabhi verify hoga jab tum project
bana kar Project URL + anon key doge** — us se pehle Google button
"setup pending" message dikhayega aur Guest mode full chalega.
