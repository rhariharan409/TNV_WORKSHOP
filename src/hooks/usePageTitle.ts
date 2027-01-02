import { useEffect } from 'react';
import {
  BRAND_PAGE_TITLE_SEPARATOR,
  FAVICON,
  APPLE_TOUCH_ICON,
  OG_IMAGE,
  ORG_NAME,
  SITE_NAME,
} from '../config/brand';

export function formatPageTitle(pageTitle?: string | null): string {
  const clean = (pageTitle || '').trim();
  if (!clean) {
    return `${SITE_NAME}${BRAND_PAGE_TITLE_SEPARATOR}${ORG_NAME}`;
  }
  return `${clean}${BRAND_PAGE_TITLE_SEPARATOR}${SITE_NAME}`;
}

export function syncHeadBrandMetadata(pageTitle?: string | null): void {
  if (typeof document === 'undefined') return;

  const formatted = formatPageTitle(pageTitle);
  document.title = formatted;

  const metaDescription = document.querySelector('meta[name="description"]');
  if (metaDescription) {
    metaDescription.setAttribute('content', `${SITE_NAME} | ${ORG_NAME}`);
  }

  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) {
    ogTitle.setAttribute('content', formatted);
  }

  const ogDescription = document.querySelector('meta[property="og:description"]');
  if (ogDescription) {
    ogDescription.setAttribute('content', `${SITE_NAME} | ${ORG_NAME}`);
  }

  const ogImage = document.querySelector('meta[property="og:image"]');
  if (ogImage) {
    ogImage.setAttribute('content', OG_IMAGE);
  }

  const iconLink = document.querySelector('link[rel="icon"]');
  if (iconLink) {
    iconLink.setAttribute('href', FAVICON);
  }

  const appleIconLink = document.querySelector('link[rel="apple-touch-icon"]');
  if (appleIconLink) {
    appleIconLink.setAttribute('href', APPLE_TOUCH_ICON);
  }
}

export function usePageTitle(pageTitle?: string | null): void {
  useEffect(() => {
    syncHeadBrandMetadata(pageTitle);
  }, [pageTitle]);
}
