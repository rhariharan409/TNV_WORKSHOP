// Centralized Brand Configuration
// Edit these constants and replace files in /public/brand/ to rebrand the application.

export const SITE_NAME: string = 'TNV Workshop';
export const SITE_NAME_TA: string = '';
export const SITE_TAGLINE: string = 'Learn. Serve. Lead.';

export const ORG_NAME: string = 'Tamil Nadu Volunteers';
export const ORG_NAME_TA: string = 'தமிழ்நாடு தன்னார்வலர்கள்';

const DEFAULT_SITE_NAME = 'TNV Workshop';
const DEFAULT_CERT_ISSUER_NAME = 'TNV WORKSHOP ACADEMY';

export const CERT_ISSUER_NAME: string =
  SITE_NAME === DEFAULT_SITE_NAME
    ? DEFAULT_CERT_ISSUER_NAME
    : `${SITE_NAME.toUpperCase()} ACADEMY`;

export const CERT_ORGANIZATION_NAME: string =
  SITE_NAME === DEFAULT_SITE_NAME ? 'TNV Workshop Academy' : `${SITE_NAME} Academy`;

export const BRAND_PAGE_TITLE_SEPARATOR = ' | ';

// Swap-ready logo paths pointing to /public/brand/
export const LOGO_MARK = '/brand/logo-mark.png';
export const LOGO_FULL = '/brand/logo-full.png';
export const LOGO_MARK_ON_DARK = '/brand/logo-mark-on-dark.png';
export const FAVICON = '/brand/favicon.svg';
export const APPLE_TOUCH_ICON = '/brand/apple-touch-icon.png';
export const OG_IMAGE = '/brand/og-image.png';

// Log prefix derived cleanly from SITE_NAME
export const BRAND_LOG_PREFIX = SITE_NAME;
