const SAFE_NEWS = {
  intl: [
    "आंतरराष्ट्रीय विज्ञान व अंतराळ क्षेत्रातील नवे उपक्रम.",
    "जागतिक पर्यावरण व शाश्वत ऊर्जेसाठी विविध देशांचे पुढाकार."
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
      return new Response(
        JSON.stringify({
          updatedAt: new Date().toISOString(),
          source: "school-safe-feed",
          ...SAFE_NEWS
        }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "public, max-age=14400"
          }
        }
      );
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
