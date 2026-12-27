import { DAILY_WORDS } from "./words.js";

const DAILY_THOUGHTS = [
  "ज्ञान हेच खरे सामर्थ्य आहे.",
  "प्रामाणिक प्रयत्न आणि शिस्त हेच यशाचे खरे गमक आहे.",
  "वाचन माणसाला समृद्ध करते आणि विचाराला दिशा देते.",
  "आजचे काम उद्यावर ढकलू नका; वेळेचे नियोजन शिका.",
  "स्वच्छता, आरोग्य आणि नम्रता हीच खरी श्रीमंती आहे.",
  "जिज्ञासा हीच सर्व शोधांची जननी आहे.",
  "एकत्र येऊन केलेले काम नेहमीच फलदायी ठरते."
];

const DAILY_SPECIALS = [
  "पृथ्वीवरील सर्वात उंच पर्वत शिखर माउंट एव्हरेस्ट आहे.",
  "भारताचे राष्ट्रीय बोधवाक्य 'सत्यमेव जयते' हे मुंडकोपनिषदातून घेतले आहे.",
  "प्रकाश हा ध्वनीपेक्षा खूप वेगाने प्रवास करतो.",
  "सौरमालेतील सर्वात मोठा ग्रह गुरू (Jupiter) आहे.",
  "महाराष्ट्राचे राज्यगीत 'जय जय महाराष्ट्र माझा' हे राजा बढे यांनी लिहिले आहे.",
  "पाण्याचा उत्कलनांक (१००°C) व गोठणबिंदू (०°C) हे प्रमाणित संदर्भ आहेत.",
  "भारतातील पहिला कृत्रिम उपग्रह 'आर्यभट्ट' १९७५ मध्ये प्रक्षेपित झाला."
];

const SAFE_NEWS_POOL = {
  intl: [
    "आंतरराष्ट्रीय विज्ञान व अंतराळ क्षेत्रातील नवे संशोधन व उपक्रम.",
    "जागतिक पर्यावरण संवर्धन व शाश्वत ऊर्जेसाठी विविध देशांचे पुढाकार.",
    "संयुक्त राष्ट्र व जागतिक आरोग्य संस्थांचे शालेय पोषण आणि शिक्षण उपक्रम.",
    "महासागर व हवामान बदलाबाबत आंतरराष्ट्रीय शास्त्रज्ञांचा नवा अभ्यास.",
    "जागतिक रोबोटिक्स व डिजिटल शिक्षणातील नवे प्रयोग.",
    "आंतरराष्ट्रीय खगोलशास्त्र मोहिमांमधून मिळालेली नवी माहिती."
  ],
  national: [
    "इस्रो व भारतीय संशोधन संस्थांचे शैक्षणिक आणि तांत्रिक प्रकल्प.",
    "देशभरातील शालेय शिक्षण व नवोपक्रम स्पर्धांना विद्यार्थ्यांचा प्रतिसाद.",
    "भारतीय विज्ञान संस्थांचे हरित तंत्रज्ञान व जलसंधारण उपक्रम.",
    "राष्ट्रीय स्तरावरील क्रीडा व कला शिष्यवृत्ती योजनांची माहिती.",
    "डिजिटल ग्रंथालये व मातृभाषेतील वाचन मोहिमांचा विस्तार.",
    "भारतीय रेल्वे व सौरऊर्जा प्रकल्पांमध्ये स्वदेशी तंत्रज्ञानाचा वापर."
  ],
  sports: [
    "भारतीय क्रिकेट, हॉकी व बॅडमिंटन खेळाडूंची उल्लेखनीय कामगिरी.",
    "शालेय क्रीडा स्पर्धांमधून नव्या खेळाडूंना प्रोत्साहन.",
    "आंतरराष्ट्रीय अ‍ॅथलेटिक्स स्पर्धेत भारतीय धावपटूंचे लक्षवेधी प्रदर्शन.",
    "बुद्धिबळ व नेमबाजीमध्ये युवा भारतीय खेळाडूंची आगेकूच.",
    "कबड्डी व खो-खो स्पर्धांमधून सांघिक खेळाची वृद्धी.",
    "पॅरा-ऑलिम्पिक व युवा क्रीडा महोत्सवात भारतीय चमूचा सहभाग."
  ]
};

const BLOCK_WORDS = [
  "murder", "killed", "rape", "crime", "arrest", "scam", "riot", "terror", "suicide", "accident", "shooting",
  "खून", "हत्या", "बलात्कार", "गुन्हा", "अटक", "अपघात", "आत्महत्या", "दंगल", "गोळीबार", "घोटाळा", "मृत्यू"
];

function getDayOfYear(dateStr) {
  const parts = String(dateStr || "").split("-");
  let d;
  if (parts.length === 3) {
    d = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
  } else {
    const now = new Date();
    d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  }
  const start = new Date(Date.UTC(d.getUTCFullYear(), 0, 0));
  return Math.floor((d - start) / 86400000);
}

function pickRotated(pool, dayNum, count = 2) {
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push(pool[(dayNum + i) % pool.length]);
  }
  return out;
}

function formatWordEntry(entry) {
  if (!entry) return "";
  if (Array.isArray(entry)) {
    const [word, pron, ipa, mr] = entry;
    return `${word} (${pron} · ${ipa}) — ${mr}`;
  }
  return `${entry.word || ""} (${entry.pron || ""} · ${entry.ipa || ""}) — ${entry.mr || ""}`.trim();
}

function getDailyWordEntry(dayNum) {
  if (!Array.isArray(DAILY_WORDS) || DAILY_WORDS.length === 0) {
    return {
      word: "Perseverance",
      pron: "पर्सिव्हिअरन्स",
      ipa: "/ˌpɜː.sɪˈvɪə.rəns/",
      mr: "चिकाटी; अडचणी असूनही न थांबता केलेले सातत्यपूर्ण प्रयत्न"
    };
  }
  const raw = DAILY_WORDS[dayNum % DAILY_WORDS.length];
  if (Array.isArray(raw)) {
    const [word, pron, ipa, mr] = raw;
    return { word, pron, ipa, mr };
  }
  return raw;
}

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

async function fetchFeed(urls, fallback, limit = 3) {
  const diag = [];
  for (let u = 0; u < urls.length; u++) {
    const feedUrl = urls[u];
    try {
      const res = await fetch(feedUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          "Accept": "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8"
        }
      });
      const xml = await res.text();
      if (!res.ok) {
        diag.push(feedUrl + " -> HTTP " + res.status);
        continue;
      }
      const matches = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];
      const out = [];
      for (let i = 0; i < matches.length; i++) {
        const m = matches[i].match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        if (!m) continue;
        const clean = decodeXml(m[1]).replace(/\s*-\s*[^-]+$/, "").trim();
        if (clean && isSafeTitle(clean) && out.indexOf(clean) === -1) {
          out.push(clean);
          if (out.length >= limit) break;
        }
      }
      if (out.length) {
        return { items: out, usedUrl: feedUrl, isFallback: false, diag };
      }
      diag.push(feedUrl + " -> 0 items (len=" + xml.length + ")");
    } catch (e) {
      diag.push(feedUrl + " -> ERR " + (e && e.message ? e.message : String(e)));
    }
  }
  return { items: fallback, usedUrl: "rotated-fallback", isFallback: true, diag };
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
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname, searchParams } = url;

    if (pathname === "/api/news" && request.method === "GET") {
      const dateParam = searchParams.get("date") || new Date().toISOString().slice(0, 10);
      const dayNum = getDayOfYear(dateParam);
      const bypassCache = searchParams.get("refresh") === "1";
      const cache = caches.default;
      const cacheKey = new Request(url.origin + "/api/news?date=" + dateParam + "&v=rot2", { method: "GET" });

      if (!bypassCache) {
        const cached = await cache.match(cacheKey);
        if (cached) return cached;
      }

      const fallbackIntl = pickRotated(SAFE_NEWS_POOL.intl, dayNum, 2);
      const fallbackNational = pickRotated(SAFE_NEWS_POOL.national, dayNum + 1, 2);
      const fallbackSports = pickRotated(SAFE_NEWS_POOL.sports, dayNum + 2, 2);

      const feeds = {
        intl: [
          "https://news.google.com/rss/headlines/section/topic/WORLD?hl=en-IN&gl=IN&ceid=IN:en",
          "https://news.google.com/rss?hl=en-IN&gl=IN&ceid=IN:en"
        ],
        national: [
          "https://news.google.com/rss/headlines/section/topic/NATION?hl=en-IN&gl=IN&ceid=IN:en",
          "https://news.google.com/rss?hl=mr&gl=IN&ceid=IN:mr"
        ],
        sports: [
          "https://news.google.com/rss/headlines/section/topic/SPORTS?hl=en-IN&gl=IN&ceid=IN:en"
        ]
      };

      const
