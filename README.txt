NoorTools – static website (HTML/CSS/vanilla JS) for https://noortools.site
Upload the contents of this folder to the root of your host. Keep the CNAME file in the root (it contains: noortools.site).

AdSense: publisher ID ca-pub-5125432512822562 (script + meta in every page <head>, ads.txt line included). Paste ad units where
"<!-- AdSense Ad Slot -->" appears. Configure Privacy & messaging (GDPR) in AdSense.
Libraries load from cdnjs.cloudflare.com: jsPDF 2.5.1, jsPDF-AutoTable 3.8.2, SheetJS 0.18.5, PDF.js 3.11.174.
Zakat live rates: api.gold-api.com (metals) and open.er-api.com (exchange rates, ExchangeRate-API – attribution in Privacy Policy).

SEO / consent notes (Nov 2026)
- Google Search Console meta tag is in index.html only. Sitemap lastmod dates are tracked per page by build.py (lastmod.json); if you edit a page by hand, update its <lastmod> in sitemap.xml.
- 404.html uses root-absolute paths and is served automatically by GitHub Pages for missing URLs; it is noindex and not in the sitemap.
- Consent: before ads go live, make sure Privacy & messaging > European regulations message is published in AdSense (a Google-certified CMP is required for EEA/UK/Switzerland).
