import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePalmLeafDimensions,
  paginatePalmLeafPagesForMobile,
  type PalmLeafPageLike,
} from '../src/lib/palmLeafMobileUtils.ts';

const SAMPLE_PAGES: PalmLeafPageLike[] = [
  {
    id: 'cover',
    isCover: true,
    heading: 'Official Learning & Service Portal',
    highlight: 'Learn. Serve. Lead.',
    description: 'Practical training, verified certificates, and civic leadership across Tamil Nadu.',
  },
  {
    id: 'who-we-are',
    heading: 'Who we are',
    highlight: '10,000+',
    description:
      'A registered volunteer body with 80G and CSR approval, growing a network of volunteers and NGOs. Goal: 10 volunteers in every panchayat.',
  },
  {
    id: 'tamil-long',
    heading: 'தமிழ்நாடு தன்னார்வலர்கள்',
    highlight: 'சமூக சேவை & கல்வி',
    description:
      'தமிழ்நாடு முழுவதும் உள்ள கல்லூரி மாணவர்களுக்கு தொழில்நுட்ப பயிற்சிகள், நேரலை வகுப்புகள், மற்றும் சரிபார்க்கப்பட்ட சான்றிதழ்கள் வழங்கப்படுகின்றன.',
  },
  {
    id: 'hindi-long',
    heading: 'तमिलनाडु स्वयंसेवक',
    highlight: 'शिक्षा और सेवा',
    description:
      'तमिलनाडु भर के कॉलेज छात्रों को व्यावहारिक परियोजनाओं, लाइव सत्रों और ऑनलाइन सत्यापित प्रमाणपत्रों के माध्यम से प्रशिक्षित किया जाता है।',
  },
  {
    id: 'your-turn',
    heading: 'Your turn',
    highlight: 'Begin your journey',
    ctaLabel: 'Log in',
    ctaTo: '/login',
  },
];

test('computePalmLeafDimensions scales from viewport width on 360px/390px and preserves 1024px+ desktop', () => {
  const mobile360 = computePalmLeafDimensions(360);
  assert.equal(mobile360.isMobileOrTablet, true);
  assert.ok(mobile360.stageWidth <= 328, `expected <= 328, got ${mobile360.stageWidth}`);
  assert.ok(mobile360.stageWidth >= 276);

  const mobile390 = computePalmLeafDimensions(390);
  assert.equal(mobile390.isMobileOrTablet, true);
  assert.ok(mobile390.stageWidth > mobile360.stageWidth);
  assert.ok(mobile390.stageWidth <= 358);

  const tabletRotated = computePalmLeafDimensions(844);
  assert.equal(tabletRotated.isMobileOrTablet, true);
  assert.ok(tabletRotated.stageWidth <= 500);

  const desktop = computePalmLeafDimensions(1280);
  assert.equal(desktop.isMobileOrTablet, false);
  assert.equal(desktop.stageWidth, 520);
  assert.equal(desktop.leafHeight, 280);
});

test('paginatePalmLeafPagesForMobile splits overflowing English, Tamil, and Hindi text into extra leaves without losing content', () => {
  const desktopDims = computePalmLeafDimensions(1280);
  const desktopPages = paginatePalmLeafPagesForMobile(SAMPLE_PAGES, desktopDims);
  assert.equal(desktopPages.length, SAMPLE_PAGES.length);

  const phoneDims = computePalmLeafDimensions(360);
  const phonePages = paginatePalmLeafPagesForMobile(SAMPLE_PAGES, phoneDims);
  assert.ok(phonePages.length > SAMPLE_PAGES.length, 'Expected long leaves to split at 360px width');

  // Ensure original text is preserved across split chunks
  const whoWeAreText = phonePages
    .filter((p) => p.id.startsWith('who-we-are'))
    .map((p) => p.description)
    .join(' ');
  assert.equal(whoWeAreText, SAMPLE_PAGES[1].description);

  const tamilText = phonePages
    .filter((p) => p.id.startsWith('tamil-long'))
    .map((p) => p.description)
    .join(' ');
  assert.equal(tamilText, SAMPLE_PAGES[2].description);

  const hindiText = phonePages
    .filter((p) => p.id.startsWith('hindi-long'))
    .map((p) => p.description)
    .join(' ');
  assert.equal(hindiText, SAMPLE_PAGES[3].description);
});
