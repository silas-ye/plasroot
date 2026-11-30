/* =========================================================================
 * config.js — 名片唯一数据源
 * 内容来源：阿里巴巴国际站店铺预览页（DAZI (LUOYANG) IMPORT AND EXPORT CO., LTD.）
 * 已知空缺：页面未展示联系人姓名 / 电话 / 邮箱 / 微信，这几项先用占位，
 *          拿到后填进 person.name 与 contact.*，页面会自动隐藏空字段。
 * ========================================================================= */
window.CARD = {
  meta: {
    version: '1.8.4',
    updatedAt: '2026-11-28',
    themeColor: '#0E0D0B',
  },

  person: {
    name: 'Sales Team',                    // TODO 换成真实联系人姓名
    familyName: 'Team',
    givenName: 'Sales',
    initials: 'PR',
    title: 'International Sales · Plastic Raw Materials',
    role: 'PP · PE · PS · ABS · PP Jumbo Bag',
    company: 'DAZI (LUOYANG) IMPORT AND EXPORT CO., LTD.',
    companyShort: 'PLASROOT',
    department: 'International Sales',
    location: 'Luoyang, Henan, China',
    timezone: 'GMT+8',
    bio:
      '4 座工厂 + 柬埔寨基地，10 万级无尘车间；' +
      'PP / PE / ABS / PVC / PET 等十类原生树脂一站式供应，常备 1200+ 品类，出口 80+ 国家。',
  },

  contact: {
    phone: { display: '', e164: '', type: 'CELL' },   // TODO 填 +86 手机号（e164 格式 +8613...）
    whatsapp: { display: '', number: '' },            // TODO 填 WhatsApp 号码（不带 +）
    email: '',                                        // TODO 填邮箱
    wechat: '',                                       // TODO 填微信号
    website: '',                                      // TODO 有独立站再填，如 https://www.plasroot.com
  },

  /* 联系方式/资料行：值为空的行不会渲染 */
  contactItems: [
    { icon: 'pin', label: '地址 / Address', value: 'Luoyang, Henan, China', copy: 'Luoyang, Henan, China' },
    { icon: 'check', label: '认证 / Certifications', value: 'ISO 9001 · 14001 · OHSAS 18001 · 22000（Intertek 审核）', copy: 'ISO 9001 / ISO 14001 / OHSAS 18001 / ISO 22000 — verified by Intertek' },
    { icon: 'globe', label: '主营 / Main Lines', value: 'PP · PE · ABS · PVC · PET · PC · POM · EVA · SBS · POE', copy: 'PP · PE · ABS · PVC · PET · PC · POM · EVA · SBS · POE' },
    { icon: 'chat', label: '响应 / Response', value: '≤1h 报价响应 · 交易保障', copy: 'Response within 1 hour · Trade Assurance' },
  ],

  stats: [
    { value: '2014', label: '成立年份' },
    { value: '80+', label: '出口国家' },
    { value: '1200+', label: '塑料品类' },
  ],

  facts: [
    { k: '主营', v: 'PP · PE · ABS · PVC · PET · PC · POM · EVA · SBS · POE' },
    { k: '基地', v: 'Luoyang 30,000–50,000 m² + Cambodia plant' },
    { k: '团队', v: '301–500 staff · in-house R&D · 5–10 QA/QC' },
    { k: '车间', v: 'Class 100k cleanroom (PP jumbo bags)' },
    { k: '认证', v: 'ISO 9001 / 14001 / OHSAS 18001 / 22000 (Intertek)' },
    { k: '交付', v: 'T/T · L/C · Escrow · FOB / CIF / EXW' },
    { k: '经验', v: 'Since 2014 · 10+ years polymer export' },
  ],

  badges: ['INTERTEK VERIFIED', 'ISO 9001 · 14001', 'IMDG COMPLIANT', 'TRADE ASSURANCE'],

  capabilities: [
    'PP', 'PE', 'ABS', 'PVC', 'PET', 'PC', 'POM', 'EVA', 'SBS', 'POE', 'Custom Compound',
  ],

  /* 底部橙色报价区（04）：文案可改，联系卡由 contact.* 自动生成 */
  quote: {
    eyebrow: '04 · QUOTE',
    title: 'Request a Quote & Loading Plan.',
    lead: '告诉我目标市场、数量和牌号要求，我会回你 CIF 报价、包装方案与交期；常备 1200+ 品类，样品可快速寄送。',
  },

  site: {
    // 部署后填真实地址；留空时二维码「本页链接」自动使用当前页面 URL
    url: 'https://silas-ye.github.io/plasroot-card/',
    title: 'PLASROOT · 电子名片',
  },

  /* 可选的“查看密码”门禁（纯前端，仅防误看，不是安全边界）
   * 1) enabled 改为 true
   * 2) hash 填 SHA-256 十六进制（生成方法见 README「用密码保护」）
   * 注意：前端校验可被绕过，敏感资料不要放前端。 */
  lock: {
    enabled: false,
    hash: '',
    title: '这是一个受保护的电子名片',
    hint: '请输入访问密码',
  },
};
