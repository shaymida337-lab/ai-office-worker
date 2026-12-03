// Renders dist/{he,en}/catalog-print.html to PDF into src/assets/catalog/ (copied to dist by build.js).
// Run after `node build.js --preview`: node qa/make-catalog-pdf.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  for (const lang of ['he', 'en']) {
    const p = await b.newPage();
    await p.goto('file://' + path.join(__dirname, '..', 'dist', lang, 'catalog-print.html'), { waitUntil: 'load' });
    await p.evaluate(() => document.querySelectorAll('.draft-banner').forEach((e) => e.remove()));
    await p.pdf({ path: path.join(__dirname, '..', 'src/assets/catalog', `nyikara-catalog-${lang}.pdf`), format: 'A4', printBackground: true, margin: { top: '14mm', bottom: '14mm', left: '12mm', right: '12mm' },
      displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: '<div style="font-size:8px;width:100%;text-align:center;color:#666">NYIKARA · 2027 · <span class="pageNumber"></span>/<span class="totalPages"></span></div>' });
    await p.close();
  }
  await b.close();
  console.log('PDFs written');
})();
