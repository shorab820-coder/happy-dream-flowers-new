# Happy Dream Flowers & Chocolate — নতুন ওয়েবসাইট

এটি নতুন Cloudflare Pages প্রজেক্ট। পুরোনো Netlify/Supabase সাইট বা ডেটা পরিবর্তন করে না।

## কী আছে
- Premium responsive storefront
- Product collection এবং AED price
- প্রতিটি পণ্যের WhatsApp order
- Admin login: `/admin.html`
- Product add/edit/delete, availability
- R2 image upload (সর্বোচ্চ 8 MB)
- D1 product database

## লাইভ করার আগে Cloudflare-এ একবারের সেটআপ

1. Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git.
2. GitHub-এ এই ZIP-এর ফাইলগুলো নতুন repository-তে upload করুন।
3. Build command ফাঁকা রাখুন; Build output directory `public`।
4. D1 Database তৈরি করুন: নাম `happy-dream-products`। D1 Console-এ `schema.sql` চালান।
5. Pages project → Settings → Bindings → D1 database binding:
   - Variable name: `DB`
   - Database: `happy-dream-products`
6. R2 bucket তৈরি করুন: `happy-dream-product-images`। Pages project-এ R2 binding:
   - Variable name: `IMAGES`
   - Bucket: `happy-dream-product-images`
7. R2 bucket-এর জন্য public access/custom domain চালু করুন। সেই base URL `PUBLIC_IMAGE_BASE_URL` variable-এ দিন।
8. Pages project → Settings → Variables and Secrets-এ:
   - `ADMIN_PASSWORD` = নিজের শক্তিশালী admin password
   - `SESSION_SECRET` = অন্তত 32 অক্ষরের random secret
   - `PUBLIC_IMAGE_BASE_URL` = R2 public/custom domain, শেষে `/` ছাড়া
9. নতুন deployment দিন। তারপর `/admin.html` খুলে লগইন করে একটি test product যোগ করুন।

## গুরুত্বপূর্ণ
- `wrangler.toml`-এর database_id placeholder স্থানীয় Wrangler CLI ব্যবহারের জন্য; Dashboard-এ binding করলে Cloudflare নিজেই সঠিক binding রাখবে।
- Admin password কখনো public HTML/JavaScript-এ লিখবেন না।
- R2 public domain সেট না করা পর্যন্ত ছবি upload কাজ করবে না।
- এই প্রজেক্টে কোনো পুরোনো Supabase image URL স্বয়ংক্রিয়ভাবে স্থানান্তর হয় না।
- লাইভ করার পর storefront এবং admin—দুটো পরীক্ষা করুন। পুরোনো সাইট/ডেটা ঠিকই থাকবে।
