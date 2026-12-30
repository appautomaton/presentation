/** Localize only the labels a pattern supplies. Leave the author's text intact. */
const labels = {
  facts: ['KEY FACTS AND DATA', '关键事实'],
  perspectives: ['PERSPECTIVES', '建议'],
  implication: ['IMPLICATION', '影响'],
  nextStep: ['NEXT STEP', '下一步'],
  drivers: ['KEY DRIVERS', '主要原因'],
  implications: ['IMPLICATIONS', '影响'],
  criteria: ['Criteria', '评估标准'],
  takeaway: ['KEY TAKEAWAY', '主要结论'],
  section: ['SECTION', '章节'],
  requirement: ['Requirement', '工作事项'],
  agenda: ['Agenda', '议程'],
  note: ['Note: ', '注：'],
  source: ['Source: ', '资料来源：'],
};

function heading(data, key) {
  if (data.headings?.[key] != null) return data.headings[key];
  const title = data.title || '';
  const zh = data.locale
    ? /^zh(?:-|$)/i.test(data.locale)
    : /\p{Script=Han}/u.test(title) && !/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(title);
  return labels[key][zh ? 1 : 0];
}

module.exports = { heading };
