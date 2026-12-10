# Gold Trading Analysis

Public XAU/USD analysis dashboard built from the former Super K repository.

## Frontend
- Responsive black/white dashboard with bottom navigation.
- TradingView Mini Chart for visual market context.
- Twelve Data OHLC via Supabase Edge Function.
- CCI(20) and MACD(12,26,9) calculated from returned OHLC candles.
- AI explanation endpoint (requires an OpenAI API key).
- Local-device analysis history.

## Deploy the static site
The existing GitHub Pages workflow deploys the root of `main` on every push to `main`.

## Configure Supabase Edge Functions
Project ref: `tataeikxoymbnvwxnwvx`

Deploy:
```sh
supabase functions deploy market-data --project-ref tataeikxoymbnvwxnwvx
supabase functions deploy ai-analysis --project-ref tataeikxoymbnvwxnwvx
```

Set secrets in Supabase (never commit these values):
```sh
supabase secrets set TWELVE_DATA_API_KEY=YOUR_TWELVE_DATA_KEY --project-ref tataeikxoymbnvwxnwvx
supabase secrets set OPENAI_API_KEY=YOUR_OPENAI_KEY --project-ref tataeikxoymbnvwxnwvx
```
Optional model override: `OPENAI_MODEL`.

## Important
- The frontend contains no provider secret keys.
- TradingView is a visual widget only; indicators use Twelve Data OHLC.
- Confirm the Twelve Data account supports the exact XAU/USD instrument and requested intervals. The function reports provider errors rather than silently substituting another symbol.
- Public Edge Function access is read-only for market data; configure suitable rate limits before heavy public traffic.
- Existing Super K database migrations are retained and are not dropped by this redesign.
- AI analysis is unavailable until `OPENAI_API_KEY` is configured.
