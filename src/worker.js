export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname, searchParams } = url;

    // 1. तारीखानुसार परिपाठ वाचणे (Public API)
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

    // 2. ॲडमिनकडून परिपाठ सेव्ह/अपडेट करणे (Protected API)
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

      const prayer = String(body.prayer || "");
      const thought = String(body.thought || "");
      const news = String(body.news || "");
      const special = String(body.special || "");

      await env.DB.prepare(
        `INSERT INTO paripath (date, prayer, thought, news, special, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, datetime('now'))
         ON CONFLICT(date) DO UPDATE SET
           prayer = excluded.prayer,
           thought = excluded.thought,
           news = excluded.news,
           special = excluded.special,
           updated_at = datetime('now')`
      )
        .bind(date, prayer, thought, news, special)
        .run();

      return json({ ok: true, date });
    }

    // 3. इतर सर्व विनंत्यांसाठी static assets (public/index.html, public/admin.html, public/icon.jpeg, public/audio/*)
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response("Not Found", { status: 404 });
  }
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
