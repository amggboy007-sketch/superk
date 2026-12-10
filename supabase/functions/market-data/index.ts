const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};
const json = (body: unknown, status = 200, extra: Record<string,string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json", ...extra } });
const intervals = new Set(["1min","5min","15min","30min","1h","4h","1day"]);
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "GET") return json({ error: "Method not allowed" }, 405);
  const key = Deno.env.get("TWELVE_DATA_API_KEY");
  if (!key) return json({ error: "ยังไม่ได้ตั้งค่า TWELVE_DATA_API_KEY ใน Supabase Secrets" }, 503);
  const url = new URL(req.url);
  const symbol = (url.searchParams.get("symbol") || "XAU/USD").toUpperCase();
  const interval = url.searchParams.get("interval") || "5min";
  const outputsize = Math.min(500, Math.max(50, Number(url.searchParams.get("outputsize") || 150)));
  if (symbol !== "XAU/USD") return json({ error: "อนุญาตเฉพาะสัญลักษณ์ XAU/USD" }, 400);
  if (!intervals.has(interval)) return json({ error: "ไม่รองรับกรอบเวลานี้" }, 400);
  const upstream = new URL("https://api.twelvedata.com/time_series");
  upstream.searchParams.set("symbol", symbol);
  upstream.searchParams.set("interval", interval);
  upstream.searchParams.set("outputsize", String(outputsize));
  upstream.searchParams.set("format", "JSON");
  upstream.searchParams.set("apikey", key);
  try {
    const response = await fetch(upstream, { headers: { "Accept": "application/json" }, signal: AbortSignal.timeout(12000) });
    const payload = await response.json();
    if (!response.ok || payload.status === "error" || !Array.isArray(payload.values)) {
      return json({ error: payload.message || payload.code || "ผู้ให้บริการข้อมูลไม่ส่งข้อมูล OHLC กลับมา", provider: "Twelve Data" }, response.status >= 400 ? response.status : 502);
    }
    return json({ symbol, interval, meta: payload.meta, values: payload.values, source: "Twelve Data", fetched_at: new Date().toISOString() }, 200, { "Cache-Control": "public, max-age=15, s-maxage=15" });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "เชื่อมต่อผู้ให้บริการข้อมูลไม่สำเร็จ" }, 502);
  }
});