# Dice room Edge Function

The browser sends room operations to the endpoint configured in `config.js`; this function forwards only the four room RPCs to Supabase. It uses the project publishable/anon key, never a service-role key.

Deploy from the workspace root with the Supabase CLI:

```powershell
supabase functions deploy dice-room --project-ref gnorravtphlienhwzfct
```

Supabase provides `SUPABASE_URL` and `SUPABASE_ANON_KEY` to the deployed function. For local function testing, the workspace `.env` can be loaded with:

```powershell
supabase functions serve dice-room --env-file supabase/.env
```

If deploying to a different project, update the function URL in `config.js` as well. Keep `.env` out of public hosting and never put a service-role key in it.
