# डिजिटल शालेय परिपाठ — Cloudflare starter

मराठी शालेय परिपाठासाठी responsive web app. Frontend static assets, API Cloudflare Worker, content D1 मध्ये आणि ऑडिओ R2 मध्ये साठवला जातो.

## आवश्यक गोष्टी
- Cloudflare account
- Node.js आणि npm
- Wrangler CLI: `npm install -g wrangler`
- Cloudflare D1 आणि R2

## 1. Install
```bash
npm install
npx wrangler login
```

## 2. D1 database तयार करा
```bash
npx wrangler d1 create marathi-school-assembly
```
कमांडमधून मिळालेला `database_id` `wrangler.toml` मध्ये भरा.

## 3. R2 bucket तयार करा
```bash
npx wrangler r2 bucket create marathi-school-audio
```

## 4. Database migration
```bash
npx wrangler d1 migrations apply marathi-school-assembly --remote
```

## 5. Admin secrets सेट करा
खालील दोन वेगळे, मजबूत secrets वापरा:
```bash
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put SESSION_SECRET
```
`SESSION_SECRET` साठी लांब random string वापरा. पासवर्ड कोणालाही शेअर करू नका.

## 6. Local preview आणि deploy
```bash
npm run dev
npm run deploy
```

Deploy झाल्यावर Workers dashboard मधील दिलेल्या `*.workers.dev` URL वर साइट उघडा. `Admin Panel` मधून लॉगिन करून मराठी घटक व ऑडिओ जोडा.

## महत्त्वाच्या नोंदी
- सुरुवातीला काही नमुना घटक दिसतात; ते फक्त preview साठी आहेत. प्रत्यक्ष database मध्ये तुमचा शालेय मजकूर/ऑडिओ admin मधून जोडा.
- आवडते घटक सध्या त्या browser मध्ये localStorage मध्ये जतन होतात.
- सध्या admin panel मध्ये घटक add/delete आणि सुविचार edit आहेत. वारानुसार प्रार्थनेचे नियम, दिनविशेष/GK व्यवस्थापन आणि अधिक granular roles पुढील आवृत्तीत जोडता येतील.
- सार्वजनिक ऑडिओ URL हा या starter मध्ये Worker मधून दिला जातो. खाजगी/परवानाधारक ध्वनीफितीच अपलोड करा.
- Google Fonts साठी इंटरनेट आवश्यक; offline वापरासाठी स्थानिक font files जोडा.
