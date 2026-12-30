const fs = require('fs');
const path = require('path');
const INTER_DIR = path.join(__dirname, '../vendor/fonts/inter');
const INTER_CSS = [400, 600, 700].map(w => {
  const file = path.join(INTER_DIR, `${w}.css`);
  return fs.readFileSync(file, 'utf8').replace(/url\(\.\//g, `url(file://${INTER_DIR}/`);
}).join('\n');

const fontFamily = "'Inter', sans-serif";
const navy       = '#123A63';
const blue       = '#2E7D9B';
const textStrong = '#101A27';
const textMuted  = '#4E6176';
const textLight  = '#8BA5BD';
const border     = '#D7E4EE';
const line       = '#8BA5BD';
const danger     = '#A43C35';

module.exports = {
  id: 'driver-tree',
  title: 'Driver Tree / Issue Tree',
  tier: 3,
  minSize: 400,   // three boxes per row clip below ~400px
  proves: 'value-driver decomposition with algebraic relationships (×, +, =)',
  data: 'Revenue decomposition: Total → Volume × Price → leaf drivers with variance',
  sectionLabel: 'Profitability Decomposition',
  actionTitle: 'The revenue miss comes from mid-tier volume, not pricing: market share loss is the root cause',
  source: 'Source: Financial model, team analysis',
  exhibitId: 'Exhibit 3.1',
  renderExhibit({ tokens }) {
    const minDim = Math.min(tokens.width, tokens.height);
    const lerp = (range) => {
      const [lo, hi] = range;
      return Math.max(lo, Math.min(hi, Math.round(lo + (minDim - 300) / (720 - 300) * (hi - lo))));
    };

    const connW      = lerp([20, 40]);
    const nodeMetric = lerp([14, 22]);
    const leafMetric = lerp([11, 17]);
    const nodePad    = lerp([6, 14]);
    const labelFont  = lerp([8, 11]);
    const opSize     = lerp([11, 16]);
    const gap        = lerp([4, 8]);

    function rootNode(label, value, delta) {
      return `<div style="display:flex;align-items:center;justify-content:center;">
        <div style="background:${navy};color:#fff;padding:${nodePad}px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;box-sizing:border-box;width:100%;">
          <div style="font-family:${fontFamily};font-size:${labelFont}px;font-weight:600;color:rgba(255,255,255,0.6);text-transform:uppercase;letter-spacing:0.04em;">${label}</div>
          <div style="font-family:${fontFamily};font-size:${nodeMetric}px;font-weight:700;line-height:1.1;margin-top:${Math.round(nodePad * 0.4)}px;">${value}</div>
          <div style="font-family:${fontFamily};font-size:${labelFont}px;font-weight:600;color:rgba(255,255,255,0.7);margin-top:${Math.round(nodePad * 0.3)}px;">${delta}</div>
        </div>
      </div>`;
    }

    function l1Node(label, value, delta, deltaColor) {
      return `<div style="border:1px solid ${navy};background:#fff;padding:${nodePad}px;display:flex;flex-direction:column;align-items:center;text-align:center;box-sizing:border-box;">
        <div style="font-family:${fontFamily};font-size:${labelFont}px;font-weight:600;color:${textLight};text-transform:uppercase;letter-spacing:0.04em;">${label}</div>
        <div style="font-family:${fontFamily};font-size:${nodeMetric}px;font-weight:700;color:${textStrong};line-height:1.1;margin-top:${Math.round(nodePad * 0.4)}px;">${value}</div>
        <div style="font-family:${fontFamily};font-size:${labelFont}px;font-weight:600;color:${deltaColor};margin-top:${Math.round(nodePad * 0.3)}px;">${delta}</div>
      </div>`;
    }

    function leafNode(label, value, delta, deltaColor, alert = false) {
      const leftBorder = alert ? `border-left:3px solid ${danger};` : '';
      return `<div style="border:1px solid ${border};${leftBorder}background:#fff;padding:${nodePad}px;display:flex;flex-direction:column;align-items:center;text-align:center;box-sizing:border-box;">
        <div style="font-family:${fontFamily};font-size:${labelFont}px;font-weight:600;color:${textLight};text-transform:uppercase;letter-spacing:0.04em;">${label}</div>
        <div style="font-family:${fontFamily};font-size:${leafMetric}px;font-weight:700;color:${textStrong};line-height:1.1;margin-top:${Math.round(nodePad * 0.4)}px;">${value}</div>
        <div style="font-family:${fontFamily};font-size:${labelFont}px;font-weight:600;color:${deltaColor};margin-top:${Math.round(nodePad * 0.3)}px;">${delta}</div>
      </div>`;
    }

    function operator(symbol) {
      return `<div style="font-family:${fontFamily};font-weight:700;color:${navy};font-size:${opSize}px;text-align:center;line-height:1;">${symbol}</div>`;
    }

    // One parent on the left, two equal rows on the right: the arms meet the middle of each row.
    const bracket = `<div style="position:relative;height:100%;width:${connW}px;">
      <div style="position:absolute;top:50%;left:0;width:50%;height:1px;background:${line};"></div>
      <div style="position:absolute;top:25%;bottom:25%;left:50%;width:1px;background:${line};"></div>
      <div style="position:absolute;top:25%;left:50%;right:0;height:1px;background:${line};"></div>
      <div style="position:absolute;bottom:25%;left:50%;right:0;height:1px;background:${line};"></div>
    </div>`;
    const straight = `<div style="display:flex;align-items:center;"><div style="width:${connW}px;height:1px;background:${line};"></div></div>`;

    const callout = `<div style="border-left:3px solid ${navy};padding-left:${nodePad}px;">
      <span style="font-family:${fontFamily};font-size:${labelFont}px;font-weight:600;color:${textMuted};">Key insight: </span><span style="font-family:${fontFamily};font-size:${labelFont}px;color:${textMuted};">Volume erosion (−8% vs plan) in mid-tier segment is the primary driver of revenue miss — market share loss of 2.8pp, not pricing, is the root cause.</span>
    </div>`;

    return `<style>${INTER_CSS}</style>
<div class="h-full w-full" style="display:grid;grid-template-rows:minmax(0,1fr) auto;gap:${gap}px;padding:2px;overflow:hidden;">
  <!-- Main driver tree: every branch is a row of equal height, so the connectors stay aligned -->
  <div style="display:grid;grid-template-columns:minmax(0,1fr) ${connW}px minmax(0,3fr);align-items:center;min-height:0;">
    ${rootNode('Total Revenue', '$4.2B', '−$280M vs plan')}
    <div style="align-self:stretch;">${bracket}</div>
    <div style="position:relative;display:grid;grid-template-rows:1fr 1fr;height:100%;">
      <div style="display:grid;grid-template-columns:minmax(0,1fr) ${connW}px minmax(0,1.6fr);align-items:center;">
        ${l1Node('Volume', '12.4M', '−8% vs plan', danger)}
        ${straight}
        <div style="display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:${gap}px;">
          ${leafNode('Mkt Size', '48M', '+2% vs plan', blue)}
          ${operator('×')}
          ${leafNode('Mkt Share', '25.8%', '−2.8pp vs plan', danger, true)}
        </div>
      </div>
      <div style="display:grid;grid-template-columns:minmax(0,1fr) ${connW}px minmax(0,1.6fr);align-items:center;">
        ${l1Node('Avg Price', '$338', '+2% vs plan', blue)}
        ${straight}
        <div style="display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:${gap}px;">
          ${leafNode('List Price', '$395', '+4% vs plan', blue)}
          ${operator('less')}
          ${leafNode('Discount', '14.4%', '+1.8pp vs plan', danger)}
        </div>
      </div>
      <div style="position:absolute;top:50%;left:0;width:calc((100% - ${connW}px) / 2.6);transform:translateY(-50%);">${operator('×')}</div>
    </div>
  </div>

  <!-- Callout -->
  ${callout}
</div>`;
  },
};
