#!/usr/bin/env node
/**
 * Dev-only Multilingual Layout & Typography Screenshot Checker
 *
 * Opens key public and portal pages across every supported language
 * at 360px (mobile) and 1440px (desktop) widths and saves screenshots.
 *
 * NOT run in CI. See README.md for usage instructions.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

const BASE_URL = (process.env.BASE_URL || 'http://localhost:5173').replace(/\/+$/, '');
const OUT_DIR = process.env.OUT_DIR || path.join('tmp', 'i18n-screenshots');
const LANGS = (process.env.LANGS || 'en,ta,hi,te,ml')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const WIDTHS = (process.env.WIDTHS || '360,1440')
  .split(',')
  .map((n) => Number(n.trim()))
  .filter((n) => Number.isFinite(n) && n > 0);

const STUDENT_EMAIL = process.env.SCREENSHOT_STUDENT_EMAIL || '';
const STUDENT_PASSWORD = process.env.SCREENSHOT_STUDENT_PASSWORD || '';
const ADMIN_EMAIL = process.env.SCREENSHOT_ADMIN_EMAIL || '';
const ADMIN_PASSWORD = process.env.SCREENSHOT_ADMIN_PASSWORD || '';
const EXPLICIT_COURSE_ID = process.env.SCREENSHOT_COURSE_ID || '';

if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`Usage: node scripts/i18n-screenshots.mjs

Environment options:
  BASE_URL                   App URL (default: http://localhost:5173)
  OUT_DIR                    Output directory (default: tmp/i18n-screenshots)
  LANGS                      Comma-separated codes (default: en,ta,hi,te,ml)
  WIDTHS                     Comma-separated viewport widths (default: 360,1440)
  SCREENSHOT_STUDENT_EMAIL   Optional student account email for protected student pages
  SCREENSHOT_STUDENT_PASSWORD Optional student password
  SCREENSHOT_ADMIN_EMAIL     Optional admin account email for /admin/courses
  SCREENSHOT_ADMIN_PASSWORD  Optional admin password
  SCREENSHOT_COURSE_ID       Optional course UUID for /student/courses/:id
`);
  process.exit(0);
}

async function loadPlaywright() {
  try {
    return await import('playwright');
  } catch {
    console.error(
      'Playwright is not installed in this project.\n' +
        'Run either:\n' +
        '  npx -p playwright node scripts/i18n-screenshots.mjs\n' +
        'or install locally for dev:\n' +
        '  npm install -D playwright && npx playwright install chromium'
    );
    process.exit(1);
  }
}

async function signIn(page, email, password) {
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);
}

async function capturePage(page, url, outPath, expectedLang) {
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(async (lang) => {
    try {
      window.localStorage.setItem('tnv-language', lang);
    } catch {
      // ignore
    }
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
  }, expectedLang);
  await page.waitForTimeout(450);

  const metrics = await page.evaluate(() => ({
    htmlLang: document.documentElement.lang,
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));

  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await page.screenshot({ path: outPath, fullPage: true });

  const overflowPx = metrics.scrollWidth - metrics.clientWidth;
  const flag = overflowPx > 2 ? ` [HORIZONTAL OVERFLOW: +${overflowPx}px]` : '';
  console.log(`Saved ${outPath} (lang=${metrics.htmlLang})${flag}`);
}

async function discoverCourseId(page) {
  if (EXPLICIT_COURSE_ID) return EXPLICIT_COURSE_ID;
  await page.goto(`${BASE_URL}/student/available-courses`, { waitUntil: 'networkidle' });
  const href = await page.evaluate(() => {
    const link = document.querySelector('a[href*="/student/courses/"]');
    return link ? link.getAttribute('href') : null;
  });
  if (!href) return null;
  const match = href.match(/\/student\/courses\/([^/?#]+)/);
  return match ? match[1] : null;
}

async function main() {
  const { chromium } = await loadPlaywright();
  const browser = await chromium.launch({ headless: true });

  try {
    for (const width of WIDTHS) {
      const height = width < 768 ? 800 : 900;

      for (const lang of LANGS) {
        // 1. Public & unauthenticated routes
        const publicContext = await browser.newContext({
          viewport: { width, height },
        });
        await publicContext.addInitScript((selectedLang) => {
          window.localStorage.setItem('tnv-language', selectedLang);
        }, lang);
        const publicPage = await publicContext.newPage();

        await capturePage(
          publicPage,
          `${BASE_URL}/`,
          path.join(OUT_DIR, lang, `${width}px-landing.png`),
          lang
        );
        await capturePage(
          publicPage,
          `${BASE_URL}/login`,
          path.join(OUT_DIR, lang, `${width}px-login.png`),
          lang
        );
        await capturePage(
          publicPage,
          `${BASE_URL}/register`,
          path.join(OUT_DIR, lang, `${width}px-register.png`),
          lang
        );
        await capturePage(
          publicPage,
          `${BASE_URL}/verify-certificate`,
          path.join(OUT_DIR, lang, `${width}px-verify-certificate.png`),
          lang
        );
        await publicContext.close();

        // 2. Student portal routes (if credentials provided)
        if (STUDENT_EMAIL && STUDENT_PASSWORD) {
          const studentContext = await browser.newContext({
            viewport: { width, height },
          });
          await studentContext.addInitScript((selectedLang) => {
            window.localStorage.setItem('tnv-language', selectedLang);
          }, lang);
          const studentPage = await studentContext.newPage();
          await signIn(studentPage, STUDENT_EMAIL, STUDENT_PASSWORD);

          await capturePage(
            studentPage,
            `${BASE_URL}/student/dashboard`,
            path.join(OUT_DIR, lang, `${width}px-student-dashboard.png`),
            lang
          );
          await capturePage(
            studentPage,
            `${BASE_URL}/student/certificates`,
            path.join(OUT_DIR, lang, `${width}px-certificates.png`),
            lang
          );

          const courseId = await discoverCourseId(studentPage);
          if (courseId) {
            await capturePage(
              studentPage,
              `${BASE_URL}/student/courses/${courseId}`,
              path.join(OUT_DIR, lang, `${width}px-course-page.png`),
              lang
            );
          } else {
            console.log(`Skipped course page (${lang}, ${width}px): set SCREENSHOT_COURSE_ID to specify one.`);
          }
          await studentContext.close();
        } else {
          console.log(
            `Skipped authenticated student routes (${lang}, ${width}px): set SCREENSHOT_STUDENT_EMAIL and SCREENSHOT_STUDENT_PASSWORD.`
          );
        }

        // 3. Admin routes (if credentials provided)
        if (ADMIN_EMAIL && ADMIN_PASSWORD) {
          const adminContext = await browser.newContext({
            viewport: { width, height },
          });
          await adminContext.addInitScript((selectedLang) => {
            window.localStorage.setItem('tnv-language', selectedLang);
          }, lang);
          const adminPage = await adminContext.newPage();
          await signIn(adminPage, ADMIN_EMAIL, ADMIN_PASSWORD);

          await capturePage(
            adminPage,
            `${BASE_URL}/admin/courses`,
            path.join(OUT_DIR, lang, `${width}px-admin-courses.png`),
            lang
          );
          await adminContext.close();
        } else {
          console.log(
            `Skipped admin courses route (${lang}, ${width}px): set SCREENSHOT_ADMIN_EMAIL and SCREENSHOT_ADMIN_PASSWORD.`
          );
        }
      }
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('Screenshot check failed:', err);
  process.exit(1);
});
