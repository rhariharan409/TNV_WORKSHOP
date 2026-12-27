export interface PalmLeafPageLike {
  id: string;
  heading: string;
  highlight: string;
  description?: string;
  isCover?: boolean;
  logoSrc?: string;
  logoAlt?: string;
  ctaLabel?: string;
  ctaTo?: string;
}

export interface MobilePalmLeafDimensions {
  isMobileOrTablet: boolean;
  stageWidth: number;
  leafHeight: number;
  innerTextWidth: number;
}

const INDIC_CHAR_REGEX = /[\u0900-\u0D7F]/;

/**
 * Computes responsive palm-leaf stage width and leaf height from the viewport width.
 * Desktop (>= 1024px) returns fixed desktop dimensions so desktop layout stays identical.
 */
export function computePalmLeafDimensions(viewportWidth: number): MobilePalmLeafDimensions {
  const vw = Number.isFinite(viewportWidth) && viewportWidth > 0 ? viewportWidth : 1024;
  if (vw >= 1024) {
    return {
      isMobileOrTablet: false,
      stageWidth: 520,
      leafHeight: 280,
      innerTextWidth: 428,
    };
  }

  // Reserve outer section padding (32px on phones, slightly wider on tablets) plus 12px bundle stack
  const horizontalMargin = vw < 640 ? 32 : 64;
  const stageWidth = Math.max(276, Math.min(vw - horizontalMargin, 500));
  const leafHeight = Math.round(Math.max(264, Math.min(320, stageWidth * 0.72)));
  // Inner readable width inside left holes (44px) + stack/padding (~48px)
  const innerTextWidth = Math.max(180, stageWidth - 92);

  return {
    isMobileOrTablet: true,
    stageWidth,
    leafHeight,
    innerTextWidth,
  };
}

function countWeightedLength(text: string): number {
  let units = 0;
  for (const ch of text) {
    units += INDIC_CHAR_REGEX.test(ch) ? 1.25 : 1;
  }
  return units;
}

function estimateLinesNeeded(text: string, charsPerLine: number): number {
  if (!text) return 0;
  const safeCap = Math.max(12, charsPerLine);
  const words = text.trim().split(/\s+/).filter(Boolean);
  let lines = 1;
  let lineUnits = 0;

  for (const word of words) {
    const wordUnits = countWeightedLength(word);
    if (lineUnits === 0) {
      if (wordUnits > safeCap) {
        lines += Math.floor((wordUnits - 0.01) / safeCap);
        lineUnits = wordUnits % safeCap || safeCap;
      } else {
        lineUnits = wordUnits;
      }
    } else if (lineUnits + 1 + wordUnits <= safeCap) {
      lineUnits += 1 + wordUnits;
    } else {
      lines += 1;
      if (wordUnits > safeCap) {
        lines += Math.floor((wordUnits - 0.01) / safeCap);
        lineUnits = wordUnits % safeCap || safeCap;
      } else {
        lineUnits = wordUnits;
      }
    }
  }
  return lines;
}

function splitTextIntoLeafChunks(text: string, maxLinesPerChunk: number, charsPerLine: number): string[] {
  const clean = text.trim();
  if (!clean) return [];
  if (estimateLinesNeeded(clean, charsPerLine) <= maxLinesPerChunk) {
    return [clean];
  }

  const words = clean.split(/\s+/).filter(Boolean);
  const chunks: string[] = [];
  let currentWords: string[] = [];

  for (const word of words) {
    const candidate = [...currentWords, word].join(' ');
    if (currentWords.length === 0 || estimateLinesNeeded(candidate, charsPerLine) <= maxLinesPerChunk) {
      currentWords.push(word);
    } else {
      chunks.push(currentWords.join(' '));
      currentWords = [word];
    }
  }

  if (currentWords.length > 0) {
    chunks.push(currentWords.join(' '));
  }

  return chunks;
}

/**
 * Splits long mobile leaves into multiple readable leaves (>= 14px text) instead of
 * shrinking font size or clipping overflow inside the palm-leaf container.
 */
export function paginatePalmLeafPagesForMobile<T extends PalmLeafPageLike>(
  pages: T[],
  dims: MobilePalmLeafDimensions
): T[] {
  if (!dims.isMobileOrTablet || !pages || pages.length === 0) {
    return pages;
  }

  // Approximate readable character width at 14px (~8px avg advance width)
  const descCharsPerLine = Math.max(20, Math.floor(dims.innerTextWidth / 8.2));
  const highlightCharsPerLine = Math.max(12, Math.floor(dims.innerTextWidth / 12.5));

  // Leaf inner vertical budget after top row (~32px), bottom row (~32px), padding (~28px)
  const middleBudgetPx = Math.max(130, dims.leafHeight - 92);
  const descLineHeightPx = 20;

  const result: T[] = [];

  for (const page of pages) {
    if (page.isCover || !page.description || !page.description.trim()) {
      result.push(page);
      continue;
    }

    const highlightLines = estimateLinesNeeded(page.highlight || '', highlightCharsPerLine);
    const highlightHeight = Math.max(26, highlightLines * 26);
    const ctaHeight = page.ctaLabel && page.ctaTo ? 46 : 0;
    const availableDescHeight = Math.max(40, middleBudgetPx - highlightHeight - ctaHeight - 10);
    const maxDescLines = Math.max(2, Math.floor(availableDescHeight / descLineHeightPx));

    const chunks = splitTextIntoLeafChunks(page.description, maxDescLines, descCharsPerLine);
    if (chunks.length <= 1) {
      result.push(page);
      continue;
    }

    chunks.forEach((chunkText, chunkIdx) => {
      const isLastChunk = chunkIdx === chunks.length - 1;
      result.push({
        ...page,
        id: chunkIdx === 0 ? page.id : `${page.id}__part_${chunkIdx + 1}`,
        description: chunkText,
        ctaLabel: isLastChunk ? page.ctaLabel : undefined,
        ctaTo: isLastChunk ? page.ctaTo : undefined,
      });
    });
  }

  return result;
}
