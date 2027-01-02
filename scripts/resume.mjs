// From scripts/: npm ci && npx playwright install chromium && npm run build
import { chromium } from 'playwright'
import { PDFDocument } from 'pdf-lib'
import { writeFile } from 'node:fs/promises'

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ javaScriptEnabled: false })
  await page.route(/^https?:/, route => route.abort())
  await page.goto(new URL('../resume.html', import.meta.url).href)
  await page.emulateMedia({ media: 'print' })
  await page.evaluate(async () => {
    // Resolve relative links against the public site for downloaded copies.
    for (const link of document.querySelectorAll('article a[href]')) {
      link.href = new URL(link.getAttribute('href'), document.querySelector('link[rel="canonical"]').href).href
    }
    await document.fonts.ready
    for (const face of document.fonts) {
      if (face.status !== 'loaded') throw new Error('Could not load ' + face.family)
    }
  })
  const bytes = await page.pdf({ preferCSSPageSize: true, tagged: true, printBackground: true })
  const pdf = await PDFDocument.load(bytes)
  if (pdf.getPageCount() !== 1) throw new Error('Résumé exceeds one page. Trim the print content before rebuilding.')
  await writeFile(new URL('../alex-resume.pdf', import.meta.url), bytes)
} finally {
  await browser.close()
}
