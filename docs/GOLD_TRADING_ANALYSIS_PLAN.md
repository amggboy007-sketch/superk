# Gold Trading Analysis — Technical Development Plan

Repository: amggboy007-sketch/superk
Working branch: feature/gold-trading-analysis
Base branch: main

## Product decisions
- Product: Gold Trading Analysis (XAU/USD)
- Public access: visitors can use the dashboard without signing in.
- Home layout: single-page dashboard with bottom navigation and focused detail views.
- Chart: TradingView Mini Chart embed.
- Market data: Twelve Data, subject to account entitlement and symbol validation.
- Indicators: locally calculated CCI(20) and MACD(12,26,9) from Twelve Data OHLC.
- Analysis: deterministic technical summary plus AI explanation; no automatic order execution.

## Architecture
1. Browser frontend (HTML/CSS/ES modules)
   - Dashboard, chart/timeframe controls, indicator panels, AI analysis, history.
   - Never contains Twelve Data or AI provider secret keys.
2. Supabase Edge Functions
   - Public read endpoints for market snapshots and candle history.
   - Validate symbol and interval against allowlists.
   - Call Twelve Data using server-side secrets.
   - Normalize provider responses into a stable internal OHLC schema.
   - Apply cache, request throttling, timeout, and provider error handling.
   - AI endpoint receives a bounded, structured technical-analysis payload.
3. Supabase database
   - Optional cached market snapshots and anonymous analysis history.
   - No authentication required for read-only dashboard access.
   - If history is persisted for anonymous visitors, use an anonymous session identifier and strict RLS; do not expose broad table writes.
   - Keep existing Super K tables/migrations intact during initial migration. Do not drop legacy tables until a separate, explicit data-retirement decision.

## Market data integration
- Verify the correct Twelve Data instrument for Gold Spot / XAUUSD using the account's symbol/reference lookup before implementation.
- Verify the user's Twelve Data plan supports the chosen instrument, requested intervals, history depth, and WebSocket (if used).
- Initial implementation should use REST time_series and quote/price endpoints through Edge Functions.
- Add WebSocket streaming only after the REST implementation is stable and the plan permits it.
- Normalize candles as { symbol, interval, datetime, open, high, low, close, volume? }.
- Store/retain timestamps in UTC; display in Asia/Bangkok.
- Never silently substitute another gold instrument if XAU/USD is unavailable. Show an explicit unavailable/stale state.
- Cache by symbol + interval; use a conservative refresh cadence based on provider limits and plan quota. Handle 429, 401, 403, timeouts, and missing values explicitly.

## TradingView chart
- Embed the TradingView Mini Chart widget as a visualization only.
- Verify the exact TradingView ticker/exchange symbol for spot gold before shipping.
- Do not assume the TradingView widget exposes its internal candles to application JavaScript.
- The independent Twelve Data OHLC feed is the source for CCI/MACD and analysis. Display provider/source labels and timestamps to make any feed differences clear.

## Indicator calculations
- CCI(20): typical price = (H + L + C) / 3; calculate 20-period SMA of typical price and mean deviation; CCI = (TP - SMA) / (0.015 * mean deviation).
- MACD(12,26,9): EMA(12) - EMA(26), signal = EMA(9) of MACD, histogram = MACD - signal.
- Use enough warm-up candles for EMA stability; do not calculate from incomplete/missing candle sequences.
- Define closed-candle vs live-candle handling explicitly. Default signal calculations should use completed candles; current forming candle may be displayed separately.
- Unit-test calculations against known reference vectors and edge cases (flat prices, insufficient candles, nulls).

## AI analysis contract
- AI must receive structured, timestamped values from the same OHLC/indicator engine.
- AI may explain trend, momentum, indicator agreement/disagreement, nearby swing levels, and risk scenarios.
- AI must not invent prices, levels, candles, or indicator values.
- Return source timestamp, timeframe, input snapshot identifier, and a concise uncertainty note.
- Label output as analysis, not a guarantee or personalized financial advice.
- AI provider and budget/rate limits remain a configuration decision; keep provider calls server-side.

## Public access and security
- Public visitors do not need Supabase Auth for dashboard read access.
- Keep Supabase anon/publishable key in the browser only if protected by correct RLS and intended for public use.
- Keep service-role key, Twelve Data API key, and AI provider key exclusively in Supabase Edge Function secrets.
- Validate all public request parameters; rate-limit expensive endpoints and AI calls.
- Do not let public clients write directly to privileged tables.
- Avoid storing personal data. If anonymous history is enabled, provide a clear retention policy and per-session access controls.

## Suggested frontend structure
- index.html
- assets/css/tokens.css
- assets/css/layout.css
- assets/css/components.css
- assets/js/app.js
- assets/js/navigation.js
- assets/js/modules/dashboard.js
- assets/js/modules/tradingview.js
- assets/js/modules/market-data.js
- assets/js/modules/indicators/cci.js
- assets/js/modules/indicators/macd.js
- assets/js/modules/analysis.js
- assets/js/modules/history.js
- supabase/functions/market-data/index.ts
- supabase/functions/ai-analysis/index.ts
- supabase/migrations/ (new additive migrations only)

## Delivery phases
1. Baseline and safe migration: preserve current main branch and legacy Supabase schema; implement on feature branch.
2. New shell: monochrome responsive dashboard, bottom navigation, empty/loading/error states.
3. Market data: Twelve Data symbol validation, Edge Function proxy, OHLC normalization, caching and quota-aware refresh.
4. TradingView: Mini Chart integration with verified symbol mapping and clear data-source labels.
5. Indicators: CCI/MACD calculations, timeframe switching, unit tests and stale-data handling.
6. Analysis: deterministic technical summary, then AI explanation with server-side provider integration.
7. History: anonymous per-session history if required, retention and RLS.
8. QA/release: mobile/desktop, provider errors, rate limits, data correctness, accessibility, security review and preview deployment.

## Acceptance criteria
- No mock/random market values in production.
- No provider secret appears in browser bundles, repository files, or logs.
- Every displayed price/indicator includes timeframe and data timestamp.
- CCI/MACD are computed from validated Twelve Data OHLC, not scraped from TradingView.
- Missing/stale data is clearly indicated; no false LIVE badge.
- Public access does not grant public write access to protected data.
- Legacy Super K data/schema is not deleted as part of the first implementation pass.

## Open technical checks before live integration
- Confirm Twelve Data account plan, quota, and Gold Spot symbol/interval entitlements.
- Confirm exact TradingView symbol mapping for the same instrument.
- Select AI provider and per-user/IP usage limits.
- Decide whether history is local-only or persisted anonymously in Supabase.
