/* =========================================================================
 * config.js — 名片唯一数据源
 * 内容来源：阿里巴巴国际站店铺预览页（Henan Plasroot New Materials Co., Ltd.）
 * 已知空缺：页面未展示联系人姓名 / 电话 / 邮箱 / 微信，这几项先用占位，
 *          拿到后填进 person.name 与 contact.*，页面会自动隐藏空字段。
 * ========================================================================= */
window.CARD = {
  meta: {
    version: '1.1.0',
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
    company: 'Henan Plasroot New Materials Co., Ltd.',
    companyShort: 'PLASROOT',
    department: 'International Sales',
    location: 'Luoyang, Henan, China',
    timezone: 'GMT+8',
    bio:
      '河南普拉斯鲁特新材料，洛阳大梓塑料全资子公司：4 座现代化工厂 + 柬埔寨海外基地，' +
      '含 10 万级无尘车间。提供 PP / PE / PS / ABS 塑胶原料一站式采购与技术咨询，' +
      '常备 1200+ 品类，通过 ISO 9001 / 14001 / OHSAS 18001 / 22000 体系认证，产品出口 80+ 国家。',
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
    { icon: 'globe', label: '主营 / Main Lines', value: 'PP · PE · PS · ABS 颗粒 / PP 集装袋', copy: 'PP / PE / PS / ABS granules, PP jumbo bag' },
    { icon: 'chat', label: '响应 / Response', value: '≤2h 报价响应 · Trade Assurance', copy: 'Response within 2 hours · Trade Assurance' },
  ],

  stats: [
    { value: '2022', label: '成立年份' },
    { value: '80+', label: '出口国家' },
    { value: '1200+', label: '塑料品类' },
  ],

  facts: [
    { k: '主营', v: 'PP / PE / PS / ABS 颗粒 · PP 集装袋' },
    { k: '基地', v: '洛阳 4 座工厂 + 柬埔寨海外工厂' },
    { k: '车间', v: '10 万级无尘车间（PP 集装袋）' },
    { k: '认证', v: 'ISO 9001 / 14001 / OHSAS 18001 / 22000' },
    { k: '交付', v: 'Trade Assurance · IMDG 合规 · 原厂检测报告' },
    { k: '口碑', v: '60%+ 复购率 · 100% 准时交付 · 7×24h 售后' },
  ],

  badges: ['INTERTEK VERIFIED', 'ISO 9001 · 14001', 'IMDG COMPLIANT', 'TRADE ASSURANCE'],

  capabilities: [
    'PP Granules', 'PE Granules', 'PS (GPPS)', 'ABS Granules', 'PP Jumbo Bag', 'OEM / ODM',
  ],

  site: {
    // 部署后填真实地址；留空时二维码「本页链接」自动使用当前页面 URL
    url: '',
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
