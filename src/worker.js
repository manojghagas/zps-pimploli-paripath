const SAFE_NEWS = {
  intl: [
    "आंतरराष्ट्रीय विज्ञान व अंतराळ क्षेत्रातील नवे उपक्रम.",
    "जागतिक पर्यावरण संवर्धन व शाश्वत ऊर्जेसाठी विविध देशांचे पुढाकार."
  ],
  national: [
    "इस्रो व भारतीय संशोधन संस्थांचे शैक्षणिक आणि तांत्रिक प्रकल्प.",
    "देशभरातील शालेय शिक्षण व नवोपक्रम स्पर्धांना विद्यार्थ्यांचा प्रतिसाद."
  ],
  sports: [
    "भारतीय क्रिकेट, हॉकी व बॅडमिंटन खेळाडूंची उल्लेखनीय कामगिरी.",
    "शालेय क्रीडा स्पर्धांमधून नव्या खेळाडूंना प्रोत्साहन."
  ]
};

const BLOCK_WORDS = [
  "murder", "killed", "rape", "crime", "arrest", "scam", "riot", "terror", "suicide", "accident", "shooting",
  "खून", "हत्या", "बलात्कार", "गुन्हा", "अटक", "अपघात", "आत्महत्या", "दंगल", "गोळीबार", "घोटाळा", "मृत्यू"
];

function isSafeTitle(title) {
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

async function fetchFeed(feedUrl, fallback, limit = 3) {
  try {
    const res = await fetch(feedUrl, {
      headers: { "User-Agent": "Mozilla/5.0 (ZPSchoolAssemblyBot)" }
    });
    if (!res.ok) return fallback;
    const xml = await res.text();
    const matches = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
    const out = [];
    for (let i = 0; i < matches.length; i++) {
      const m = matches[i].match(/<title>([\s\S]*?)<\/title>/);
      if (!m) continue;
      const clean = decodeXml(m[1]).replace(/\s*-\s*[^-]+$/, "").trim();
      if (clean && isSafeTitle(clean) && out.indexOf(clean) === -1) {
        out.push(clean);
        if (out.length >= limit) break;
      }
    }
    return out.length ? out : fallback;
  } catch (e) {
    return fallback;
  }
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname, searchParams } = url;

    if (pathname === "/api/news" && request.method === "GET") {
      const cache = caches.default;
      const cacheKey = new Request(url.origin + "/api/news?v=live1", { method: "GET" });
      const cached = await cache.match(cacheKey);
      if (cached) return cached;

      const feeds = {
        intl: "https://news.google.com/rss/search?q=world+science+space+UN+when:2d&hl=mr&gl=IN&ceid=IN:mr",
        national: "https://news.google.com/rss/search?q=India+ISRO+education+awards+when:2d&hl=mr&gl=IN&ceid=IN:mr",
        sports: "https://news.google.com/rss/search?q=cricket+hockey+badminton+olympics+India+when:2d&hl=mr&gl=IN&ceid=IN:mr"
      };

      const [intl, national, sports] = await Promise.all([
        fetchFeed(feeds.intl, SAFE_NEWS.intl, 3),
        fetchFeed(feeds.national, SAFE_NEWS.national, 3),
        fetchFeed(feeds.sports, SAFE_NEWS.sports, 3)
      ]);

      const resp = new Response(
        JSON.stringify({
          updatedAt: new Date().toISOString(),
          source: "google-rss-live",
          intl,
          national,
          sports
        }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "public, max-age=3600"
          }
        }
      );

      await cache.put(cacheKey, resp.clone());
      return resp;
    }

    if (pathname === "/api/paripath" && request.method === "GET") {
      const date = searchParams.get("date");
      if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return json({ error: "योग्य तारीख (YYYY-MM-DD) द्या." }, 400);
      }
      const row = await env.DB.prepare(
        "SELECT date, prayer, thought, news, special, updated_at FROM paripath WHERE date = ?"
      )
        .bind(date)
        .first();
      return json(row || {});
    }

    if (pathname === "/api/admin/paripath" && request.method === "POST") {
      const expectedPassword = env.ADMIN_PASSWORD || "";
      const providedPassword = request.headers.get("x-admin-password") || "";
      if (!expectedPassword) {
        return json({ error: "सर्व्हरवर ADMIN_PASSWORD सेट केलेला नाही." }, 500);
      }
      if (!providedPassword || providedPassword !== expectedPassword) {
        return json({ error: "चुकीचा किंवा अपूर्ण पासवर्ड." }, 401);
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: "अवैध JSON डेटा." }, 400);
      }

      const date = String(body.date || "").trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return json({ error: "योग्य तारीख आवश्यक आहे." }, 400);
      }

      await env.DB.prepare(
        "INSERT INTO paripath (date, prayer, thought, news, special, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, datetime('now')) ON CONFLICT(date) DO UPDATE SET prayer = excluded.prayer, thought = excluded.thought, news = excluded.news, special = excluded.special, updated_at = datetime('now')"
      )
        .bind(
          date,
          String(body.prayer || ""),
          String(body.thought || ""),
          String(body.news || ""),
          String(body.special || "")
        )
        .run();

      return json({ ok: true, date });
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response("Not Found", { status: 404 });
  }
};
