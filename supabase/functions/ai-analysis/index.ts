const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!apiKey) return json({ error: "ยังไม่ได้ตั้งค่า OPENAI_API_KEY ใน Supabase Secrets" }, 503);
  try {
    const input = await req.json();
    const required = ["price","cci","macd","signal","hist","interval"];
    if (!required.every(k => Number.isFinite(Number(input[k])) || k === "interval")) return json({ error: "ข้อมูล Indicator ไม่ครบหรือไม่ถูกต้อง" }, 400);
    const snapshot = {
      symbol: "XAU/USD",
      timeframe: String(input.interval).slice(0, 8),
      latest_close: Number(input.price),
      cci_20: Number(input.cci),
      macd: Number(input.macd),
      signal: Number(input.signal),
      histogram: Number(input.hist),
    };
    const prompt = "วิเคราะห์ข้อมูลเทคนิคทองคำ XAU/USD จาก snapshot ที่ให้เท่านั้น ห้ามแต่งราคา แนวรับแนวต้าน หรือข้อมูลข่าวที่ไม่มีมาให้ อธิบายทิศทางและโมเมนตัม ความสอดคล้อง/ขัดแย้งของ CCI กับ MACD ความไม่แน่นอน และความเสี่ยง ใช้ภาษาไทย กระชับ ไม่ให้คำสั่งซื้อขายแบบฟันธง และย้ำว่าไม่ใช่คำแนะนำการลงทุน ข้อมูล: " + JSON.stringify(snapshot);
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Authorization": "Bearer " + apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ model: Deno.env.get("OPENAI_MODEL") || "gpt-4o-mini", temperature: 0.2, messages: [{ role: "user", content: prompt }] }),
      signal: AbortSignal.timeout(20000),
    });
    const result = await response.json();
    if (!response.ok) return json({ error: result.error?.message || "AI provider request failed" }, 502);
    return json({ analysis: result.choices?.[0]?.message?.content || "ไม่พบผลวิเคราะห์", snapshot, generated_at: new Date().toISOString() });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "AI analysis failed" }, 502);
  }
});