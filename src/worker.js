const BLOCK_WORDS = [
  "murder", "killed", "rape", "crime", "arrest", "scam", "riot", "terror", "suicide", "accident",
  "खून", "हत्या", "बलात्कार", "गुन्हा", "अटक", "अपघात", "आत्महत्या", "दंगल", "गोळीबार", "घोटाळा", "मृत्यू"
];

function isAssemblySafe(title) {
  const t = String(title || "").toLowerCase();
  return !BLOCK_WORDS.some((w) => t.includes(w));
}

function decodeXml(str) {
  return String(str || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

async function fetchRssTitles(rssUrl, limit = 4) {
  const res = await fetch(rssUrl, { headers: { "User-Agent": "Mozilla/5.0 (ZPSchoolBot)" } });
  if (!res.ok) return [];
  const xml = await res.text();
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)];
  const out = [];
  for (const m of items) {
    const titleMatch = m[1].match(/<title>([\s\S]*?)<\/title>/);
    if (!titleMatch) continue;
    const clean = decodeXml(titleMatch[1]).replace(/\s*-\s*[^-]+$/, "").trim();
    if (clean && isAssemblySafe(clean) && !out.includes(clean)) {
      out.push(clean);
      if (out.length >= limit) break;
    }
  }
  return out;
}

async function handleNews(request) {
  const cache = caches.default;
  const cacheKey = new Request(new URL(request.url).origin + "/api/news?v=1", { method: "GET" });
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  const feeds = {
    intl: "https://news.google.com/rss/search?q=world+science+space+UN+when:2d&hl=mr&gl=IN&ceid=IN:mr",
    national: "https://news.google.com/rss/search?q=India+ISRO+education+awards+when:2d&hl=mr&gl=IN&ceid=IN:mr",
    sports: "https://news.google.com/rss/search?q=cricket+hockey+badminton+olympics+India+when:2d&hl=mr&gl=IN&ceid=IN:mr"
  };

  const [intl, national, sports] = await Promise.all([
    fetchRssTitles(feeds.intl, 4).catch(() => []),
    fetchRssTitles(feeds.national, 4).catch(() => []),
    fetchRssTitles(feeds.sports, 4).catch(() => [])
  ]);

  const resp = new Response(JSON.stringify({ updatedAt: new Date().toISOString(), intl, national, sports }), {
    status: 200,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=14400" }
  });
  await cache.put(cacheKey, resp.clone());
  return resp;
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname, searchParams } = url;

    if (pathname === "/api/news" && request.method === "GET") {
      return handleNews(request);
    }

    if (pathname === "/api/paripath" && request.method === "GET") {
      const date = searchParams.get("date");
      if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return json({ error: "योग्य तारीख (YYYY-MM-DD) द्या." }, 400);
      }
      const row = await env.DB.prepare(
        "SELECT date, prayer, thought, news, special, updated_at FROM paripath WHERE date = ?"
      ).bind(date).first();
      return json(row || {});
    }

    if (pathname === "/api/admin/paripath" && request.method === "POST") {
      const expectedPassword = env.ADMIN_PASSWORD || "";
      const providedPassword = request.headers.get("x-admin-password") || "";
      if (!expectedPassword) return json({ error: "सर्व्हरवर ADMIN_PASSWORD सेट केलेला नाही." }, 500);
      if (!providedPassword || providedPassword !== expectedPassword) {
        return json({ error: "चुकीचा किंवा अपूर्ण पासवर्ड." }, 401);
      }
      let body;
      try { body = await request.json(); } catch { return json({ error: "अवैध JSON डेटा." }, 400); }
      const date = String(body.date || "").trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return json({ error: "योग्य तारीख आवश्यक आहे." }, 400);

      await env.DB.prepare(
        `INSERT INTO paripath (date, prayer, thought, news, special, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, datetime('now'))
         ON CONFLICT(date) DO UPDATE SET
           prayer = excluded.prayer, thought = excluded.thought,
           news = excluded.news, special = excluded.special, updated_at = datetime('now')`
      ).bind(date, String(body.prayer || ""), String(body.thought || ""), String(body.news || ""), String(body.special || "")).run();
      return json({ ok: true, date });
    }

    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response("Not Found", { status: 404 });
  }
};
