/**
 * Theme — reads a palette name and returns a flat theme object.
 *
 * Usage:
 *   const theme = loadTheme('consulting-mckinsey');
 *   theme.accent  // '123A63'
 *   theme.font    // 'Arial'
 */

const fs = require('fs');
const path = require('path');

const PALETTES_DIR = path.join(__dirname, '..', 'palettes');

// Built-in themes (parsed from palette markdown files)
const THEMES = {
  'consulting-mckinsey': {
    name: 'McKinsey',
    accent:    '123A63',
    canvas:    'F3F6FA',
    mist:      'E4EDF7',
    structure: 'C7D5E5',
    midnight:  '0A0E14',
    text:      '101A27',
    textSec:   '4E6176',
    textFine:  '71859A',
    border:    'C7D5E5',
    positive:  '3A8F5C',
    caution:   'D4A843',
    negative:  'B66A5C',
    font:      'Delineate',
    fontDisplay: 'Delineate',
    embed: [
      { family: 'Delineate', regular: 'delineate/Delineate-Regular.ttf', bold: 'delineate/Delineate-Bold.ttf' },
      { family: 'Delineate Tabular', regular: 'delineate/DelineateTabular-Regular.ttf', bold: 'delineate/DelineateTabular-Bold.ttf' },
      { family: 'Delineate Serif', regular: 'delineate/DelineateSerif-Regular.ttf', bold: 'delineate/DelineateSerif-Bold.ttf' },
    ],
    headerBar: true,
    author:    'appcubic',
    exhibit: {
      font: 'Delineate', tableFont: 'Delineate Tabular', titleFont: 'Delineate Serif', titleColor: '000000', ink: '051C2C', fine: '333333', rule: '9AA3A8',
      page: 'FFFFFF', panel: 'E6E6E6', zone: 'E8F4FC', focus: '2251FF',
      context: ['7F8B93', 'C5CCD1'], tints: ['2251FF', '8FA6FF', 'C9D3FF'],
    },
    frame: {
      style: 'panel', page: 'FFFFFF', ink: '051C2C', strong: '051C2C', quiet: '333333', rule: '9AA3A8', accent: '051C2C',
      titleFont: 'Delineate Serif', titleColor: '000000', topicColor: '051C2C', numFont: 'Delineate Tabular',
      panel: 'E6E6E6', band: 'E8F4FC', focus: '2251FF', good: '2251FF', mark: '2251FF', context: ['B4BDC3', 'D9DEE1'],
      shades: ['2251FF', '8FA6FF', 'D9DEE1', 'A3AEB5', '051C2C'],
    },
  },
  'consulting-bcg': {
    name: 'BCG',
    accent:    '0F6B4F',
    rule:      '6AB648',
    canvas:    'FFFFFF',
    mist:      'F5F6F4',
    structure: 'D0D0D0',
    midnight:  '1A1A1A',
    text:      '111111',
    textSec:   '5F6368',
    textFine:  '71859A',
    border:    'D0D0D0',
    positive:  '3E9E5A',
    caution:   'E7B33D',
    negative:  'C85A54',
    font:      'Trebuchet MS',
    fontDisplay: 'Trebuchet MS',
    frame: {
      style: 'split', page: 'FFFFFF', ink: '3F3F3F', strong: '03522D', quiet: '6E6E6E', rule: '9A9A9A', accent: '197A56',
      titleColor: '197A56', topicColor: '03522D', panel: '197A56', band: 'E3F4EA', focus: '29BA74', good: '197A56', mark: '03522D',
      context: ['B1B1B1', 'D6D6D6'], shades: ['03522D', '8CC3AA', 'DCDCDC', 'B1B1B1', '197A56'],
    },
    headerBar: true,
    author:    'appcubic',
  },
  'consulting-bain': {
    name: 'Bain',
    accent:    'CC0000',
    canvas:    'F5F4F2',
    mist:      'E8E5E2',
    structure: 'D0D0D0',
    midnight:  '2B2B2B',
    text:      '1A1A1A',
    textSec:   '666666',
    textFine:  '888888',
    border:    'D0D0D0',
    positive:  '2E7D32',
    caution:   'E8A317',
    negative:  'CC0000',
    font:      'Delineate',
    fontDisplay: 'Delineate',
    embed: [{ family: 'Delineate', regular: 'delineate/Delineate-Regular.ttf', bold: 'delineate/Delineate-Bold.ttf' }],
    frame: {
      style: 'tabs', page: 'FFFFFF', ink: '111111', strong: '2D475A', quiet: '333333', rule: '9A9A9A', accent: 'CC0000',
      titleColor: '000000', topicColor: '000000', panel: 'EAEFF3', focus: '2D475A', good: '2D475A', mark: 'CC0000',
      context: ['B4B4B4', 'D5D9DC'], shades: ['2D475A', '8FA6BC', 'D5D9DC', 'B4B4B4', '5C5C5C'],
    },
    headerBar: false,
    author:    'appcubic',
  },
  'founder': {
    name: 'Founder',
    accent:    '0B2D72',
    accentLight: '0992C2',
    canvas:    'F5F8FB',
    mist:      'EDF2F7',
    structure: 'D4DEE8',
    midnight:  '0B2D72',
    text:      '333333',
    textSec:   '666666',
    textFine:  '999999',
    border:    'D4DEE8',
    positive:  '2E9E5A',
    caution:   'E8A317',
    negative:  'D04545',
    font:      'Arial',
    fontDisplay: 'Arial',
    headerBar: true,
    author:    'appcubic',
  },
  'sequoia': {
    name: 'Sequoia',
    accent:    'E8554D',
    canvas:    '0D0B0A',
    mist:      '1A1614',
    structure: '2A2420',
    midnight:  '0D0B0A',
    text:      'F5F0E5',
    textSec:   'B0B0B0',
    textFine:  '999999',
    border:    '2A2420',
    positive:  'E8554D',
    caution:   'D4554D',
    negative:  'E8554D',
    font:      'Arial',
    fontDisplay: 'Georgia',
    headerBar: false,
    darkMode:  true,
    author:    'appcubic',
  },
};

// A color laid over another at the given share, so tints work on light and dark pages.
function mix(hex, share, onto = 'FFFFFF') {
  return [0, 2, 4].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * share + parseInt(onto.slice(i, i + 2), 16) * (1 - share))
    .toString(16).padStart(2, '0')).join('').toUpperCase();
}

// Exhibit tokens for a palette that does not set its own, such as a brand identity.
function exhibitFrom(theme) {
  const page = theme.canvas, focus = theme.chartPrimary || theme.accent;
  return {
    font: theme.font, tableFont: theme.font, titleFont: theme.fontDisplay, titleColor: theme.text, ink: theme.text, fine: theme.textSec, rule: theme.border,
    page, panel: theme.mist, zone: mix(focus, 0.08, page), focus,
    context: ['7F8B93', 'C5CCD1'], tints: [focus, mix(focus, 0.5, page), mix(focus, 0.25, page)],
  };
}

/**
 * Load a theme by palette name.
 * @param {string} paletteName - e.g., 'consulting-mckinsey', 'founder', 'sequoia'
 * @returns {object} theme object with color tokens, font names, and flags
 */
function loadTheme(paletteName) {
  const theme = THEMES[paletteName];
  if (!theme) {
    const available = Object.keys(THEMES).join(', ');
    throw new Error(`Unknown palette "${paletteName}". Available: ${available}`);
  }
  return { ...theme, exhibit: theme.exhibit || exhibitFrom(theme) };
}

module.exports = { loadTheme, mix, THEMES };
