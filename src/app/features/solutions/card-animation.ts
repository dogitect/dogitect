// Copyright 2026 Leon Xia. MIT License.

/**
 * @fileoverview Pure helpers that compute per-card transform/opacity/z-index
 * styles for the scroll-driven stack used on the Solutions pages.
 */

export interface CardStyle {
  readonly transform: string;
  readonly opacity: string;
  readonly zIndex: string;
  readonly boxShadow: string;
}

const BOX_SHADOW = '0 -20px 60px rgba(0, 0, 0, 0.5)';
const NO_SHADOW = 'none';

/** Maximum scale-down applied to the active card as it scrolls away. */
const ACTIVE_SCALE_REDUCTION = 0.05;

/** Maximum opacity dim applied to the active card as it scrolls away. */
const ACTIVE_OPACITY_REDUCTION = 0.3;

/** Translation distance (in %) for the next card sliding into view. */
const NEXT_CARD_OFFSET_PERCENT = 100;

/**
 * The incoming case slides over the outgoing one. The page owns interaction
 * independently of which of the two cards is being transformed.
 */
export function computeStackedCardStyles(
  count: number,
  position: number
): CardStyle[] {
  const base = Math.floor(position);
  const scrollProgress = position - base;
  return Array.from({ length: count }, (_, index) => {
    if (index < base) {
      return {
        transform: 'translateY(0) scale(1)',
        opacity: '0.7',
        zIndex: String(index),
        boxShadow: BOX_SHADOW,
      };
    }
    if (index === base) {
      const scale = 1 - scrollProgress * ACTIVE_SCALE_REDUCTION;
      const opacity = 1 - scrollProgress * ACTIVE_OPACITY_REDUCTION;
      return {
        transform: `translateY(0) scale(${scale})`,
        opacity: String(opacity),
        zIndex: String(count + index),
        boxShadow: BOX_SHADOW,
      };
    }
    if (index === base + 1) {
      const translateY = (1 - scrollProgress) * NEXT_CARD_OFFSET_PERCENT;
      return {
        transform: `translateY(${translateY}%)`,
        opacity: '1',
        zIndex: String(count * 2 + 1),
        boxShadow: scrollProgress > 0 ? BOX_SHADOW : NO_SHADOW,
      };
    }
    return {
      transform: 'translateY(100%)',
      opacity: '1',
      zIndex: String(index),
      boxShadow: NO_SHADOW,
    };
  });
}
