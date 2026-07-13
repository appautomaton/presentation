/**
 * Grid — spatial contract for all slide layouts.
 *
 * Every pattern function uses these constants to position content.
 * Change a value here → all 17 patterns adjust automatically.
 *
 * Slide canvas: 13.333" × 7.5" (pptxgenjs LAYOUT_WIDE — PowerPoint's
 * modern Widescreen default, 12,192,000 × 6,858,000 EMU)
 */

const GRID = {
  // Slide dimensions
  slideW:      13.3333,
  slideH:      7.5,

  // Header
  headerH:     0.1107,     // 8pt header bar

  // Margins (symmetric top/bottom)
  marginL:     0.7467,
  marginR:     0.7467,
  contentW:    11.84,      // 13.3333 - 0.7467 - 0.7467

  // Title zone
  tagY:        0.44,       // section tag baseline
  titleY:      0.64,       // action title baseline
  subtitleY:   0.96,       // subtitle / context line

  // Body zone
  bodyY:       1.20,       // body content starts
  bodyEndY:    6.60,       // body content must end
  bodyH:       5.40,       // bodyEndY - bodyY

  // Footer zone (symmetric with top margin)
  footerRuleY: 6.9333,     // thin rule
  footerTextY: 7.0667,     // source, logo, page number

  // Cell padding (for tables, grids)
  cellPad:     0.20,
};

/**
 * Center content vertically within the body zone.
 * @param {number} contentH - total height of content block (inches)
 * @returns {number} - Y position to start content
 */
GRID.centerY = function(contentH) {
  if (contentH > this.bodyH + 0.01) {
    console.warn(`[deck-design-ppt] content ${contentH.toFixed(2)}" exceeds body zone ${this.bodyH.toFixed(2)}" and will overflow toward the footer. Trim to the slot budget.`);
  }
  return this.bodyY + (this.bodyH - contentH) / 2;
};

/**
 * Center content vertically within the full slide (for covers, dividers).
 * @param {number} contentH - total height of content block (inches)
 * @returns {number} - Y position to start content
 */
GRID.centerSlideY = function(contentH) {
  return (this.slideH - contentH) / 2;
};

module.exports = GRID;
