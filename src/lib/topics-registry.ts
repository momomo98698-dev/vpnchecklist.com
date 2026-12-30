/**
 * Unified 24-Topic Registry (Group A: 8 Purchase Nav, Group B: 8 Scenes, Group C: 8 Trial Knowledge).
 * Every required governance field is maintained in one canonical registry.
 */

export interface TopicEntry {
  topicId: string;
  group: 'A' | 'B' | 'C';
  groupName: string;
  label: string;
  order: number;
  primaryKeyword: string;
  secondaryKeywords: string[];
  representativeQuery: string;
  userTask: string;
  evidenceId: string;
  canonicalUrl: string;
  pageType: 'guide' | 'tool' | 'hub' | 'scene' | 'methodology';
  depth: 'S++' | 'S+' | 'S' | 'A' | 'T';
  priority: 'P0' | 'P1';
  subtopics: string[];
  entities: string[];
  originalContribution: string;
  tools: string[];
  relatedLinks: string[];
  commercialPath: string | null;
  crossSiteOwner: string;
  desktopPosition: string;
  mobilePosition: string;
  reviewStatus: '草稿' | '事实核验' | '待真人审核';
  reviewDueAt: string;
  acceptanceMethod: string;
}

export const TOPICS_REGISTRY: TopicEntry[] = [
  // Group A — Top Purchase Navigation (8)
  {
    topicId: 'A01', group: 'A', groupName: '顶部选购导航', label: '购买VPN推荐', order: 1,
    primaryKeyword: 'VPN推荐', secondaryKeywords: ['购买VPN推荐', 'VPN怎么选', 'VPN购买注意事项'],
    representativeQuery: '购买VPN前怎么筛选不踩坑', userTask: '按设备、试用条件、付款与证据筛选，无依据不看假榜单',
    evidenceId: 'EV-GUIDE-A01', canonicalUrl: '/vpn-recommend/', pageType: 'guide', depth: 'S+', priority: 'P0',
    subtopics: ['需求确认', '独立VPN与机场区分', '付款与试用条件', '证据分级'], entities: ['VPN应用', '试用检查清单'],
    originalContribution: '无商业排行榜偏置的购买前条件筛选表与决策路径', tools: ['/tools/trial-checklist/', '/tools/cost/'],
    relatedLinks: ['/airport-recommend/', '/compare/', '/free-vs-paid/', '/methodology/'], commercialPath: null,
    crossSiteOwner: 'vpnchecklist.com', desktopPosition: '顶部导航第1项 + 底部选购指南', mobilePosition: '移动菜单 + 选购快捷入口',
    reviewStatus: '待真人审核', reviewDueAt: '2027-03-27', acceptanceMethod: '检查筛选清单、无假榜单、内链可达、SEO与FAQ一致',
  },
  {
    topicId: 'A02', group: 'A', groupName: '顶部选购导航', label: '机场推荐', order: 2,
    primaryKeyword: '机场推荐', secondaryKeywords: ['机场试用', '机场购买注意事项', '月付机场'],
    representativeQuery: '机场试用和选购前要检查什么', userTask: '核对购买前条件、套餐限制、流量倍率与验证方法',
    evidenceId: 'EV-DB-V4.1.1', canonicalUrl: '/airport-recommend/', pageType: 'guide', depth: 'S+', priority: 'P0',
    subtopics: ['项目方资料边界', '套餐与额度区分', '冲突字段警示', '试用核对'], entities: ['光速云', '79家授权档案'],
    originalContribution: '基于79家数据库（560条套餐）汇总的机场核验要点与冲突避坑清单', tools: ['/tools/trial-checklist/', '/compare/'],
    relatedLinks: ['/brands/', '/brands/guangsuyun/', '/pricing/', '/monthly/'], commercialPath: '/brands/guangsuyun/',
    crossSiteOwner: 'vpnchecklist.com（选购核对边界）', desktopPosition: '顶部导航第2项 + 底部选购指南', mobilePosition: '移动菜单 + 选购快捷入口',
    reviewStatus: '待真人审核', reviewDueAt: '2027-03-27', acceptanceMethod: '验证授权边界、推广披露与非推广隔离',
  },
  {
    topicId: 'A03', group: 'A', groupName: '顶部选购导航', label: '服务对比', order: 3,
    primaryKeyword: 'VPN对比', secondaryKeywords: ['机场对比', '机场和VPN区别', '代理和VPN区别'],
    representativeQuery: '独立VPN、机场订阅和代理IP怎么横向对比', userTask: '添加/移除多个服务，支持只看差异、清空及未知项显式标注',
    evidenceId: 'EV-DB-V4.1.1', canonicalUrl: '/compare/', pageType: 'tool', depth: 'T', priority: 'P0',
    subtopics: ['服务类型区分', '费用与续费比较', '设备与隐私对比', '证据缺口提示'], entities: ['VPN', '机场', '代理IP'],
    originalContribution: '交互式横向对比器（支持只看差异、清空、不可比字段标不适用）', tools: ['/tools/cost/', '/tools/refund-check/'],
    relatedLinks: ['/pricing/', '/brands/', '/articles/vpn-vs-airport-vs-proxy/'], commercialPath: null,
    crossSiteOwner: 'vpnchecklist.com（试用与消费规则视角）', desktopPosition: '顶部导航第3项 + 底部选购指南', mobilePosition: '移动菜单 + 选购快捷入口',
    reviewStatus: '待真人审核', reviewDueAt: '2027-03-27', acceptanceMethod: 'E2E验证添加/移除/只看差异/清空/无匹配及关闭推广一致性',
  },
  {
    topicId: 'A04', group: 'A', groupName: '顶部选购导航', label: '套餐价格', order: 4,
    primaryKeyword: 'VPN套餐价格', secondaryKeywords: ['VPN多少钱一个月', '机场价格', 'VPN价格'],
    representativeQuery: '首付与月均价格有什么区别', userTask: '查看首次实付、折算月均、最低周期、币种与资料日期',
    evidenceId: 'EV-DB-V4.1.1', canonicalUrl: '/pricing/', pageType: 'tool', depth: 'T', priority: 'P0',
    subtopics: ['币种分离', 'GiB与GB换算', '一次性与周期区分', '64组同周期线索'], entities: ['560条套餐行', '716个报价分支'],
    originalContribution: '严格拆分 CNY/USD 与周期/一次性的价格总表及异常双值隔离展示', tools: ['/tools/cost/', '/compare/'],
    relatedLinks: ['/monthly/', '/annual/', '/research/transparency-study/'], commercialPath: null,
    crossSiteOwner: 'vpnchecklist.com', desktopPosition: '顶部导航第4项 + 底部选购指南', mobilePosition: '移动菜单 + 选购快捷入口',
    reviewStatus: '待真人审核', reviewDueAt: '2027-03-27', acceptanceMethod: '核对年付不混入月付、USD不跨币种排序、GiB换算说明',
  },
  {
    topicId: 'A05', group: 'A', groupName: '顶部选购导航', label: '月付方案', order: 5,
    primaryKeyword: 'VPN月付', secondaryKeywords: ['月付机场', '单月购买VPN'],
    representativeQuery: '哪些套餐真正支持单月购买', userTask: '只筛选真实单月购买资格，区分连续订阅与单月购买',
    evidenceId: 'EV-DB-V4.1.1', canonicalUrl: '/monthly/', pageType: 'guide', depth: 'S', priority: 'P1',
    subtopics: ['单月资格过滤', '年付折算排除规则', '连续订阅与手动月购'], entities: ['真实月付报价分支'],
    originalContribution: '自动过滤掉全部仅标年付/季付折算月均的“伪月付”条目', tools: ['/tools/cost/'],
    relatedLinks: ['/annual/', '/pricing/', '/articles/monthly-vs-annual-math/'], commercialPath: null,
    crossSiteOwner: 'vpnchecklist.com', desktopPosition: '顶部导航第5项 + 底部选购指南', mobilePosition: '移动菜单 + 选购快捷入口',
    reviewStatus: '待真人审核', reviewDueAt: '2027-03-27', acceptanceMethod: '断言96元/年类目不出现在月付列表',
  },
  {
    topicId: 'A06', group: 'A', groupName: '顶部选购导航', label: '年付方案', order: 6,
    primaryKeyword: 'VPN年付', secondaryKeywords: ['VPN年费', 'VPN续费价格'],
    representativeQuery: '买年付套餐前要算清哪些长期风险', userTask: '评估提前付款风险、首购折扣失效、续费涨价与退款窗口',
    evidenceId: 'EV-DB-V4.1.1', canonicalUrl: '/annual/', pageType: 'guide', depth: 'S', priority: 'P1',
    subtopics: ['12/24个月累计现金流', '续费涨价识别', '30天与自然月重置差异'], entities: ['年付报价分支', '续费规则'],
    originalContribution: '首期实付与未知续费分离测算模型与年付风险核对表', tools: ['/tools/cost/', '/tools/refund-check/'],
    relatedLinks: ['/monthly/', '/pricing/', '/articles/vpn-renewal-price-trap/'], commercialPath: null,
    crossSiteOwner: 'vpnchecklist.com', desktopPosition: '顶部导航第6项 + 底部选购指南', mobilePosition: '移动菜单 + 选购快捷入口',
    reviewStatus: '待真人审核', reviewDueAt: '2027-03-27', acceptanceMethod: '检查首12/24个月现金事件边界及反例20/21说明',
  },
  {
    topicId: 'A07', group: 'A', groupName: '顶部选购导航', label: '免费与付费', order: 7,
    primaryKeyword: '免费VPN与付费VPN', secondaryKeywords: ['VPN免费试用', 'VPN退款保证'],
    representativeQuery: '免费套餐、限时试用和退款保证有什么区别', userTask: '区分4类机制，核对隐藏限制与不适用情况',
    evidenceId: 'EV-RES-002', canonicalUrl: '/free-vs-paid/', pageType: 'guide', depth: 'S+', priority: 'P0',
    subtopics: ['永久免费版', '限时试用', '付费退款保证', '优惠首期订阅'], entities: ['Proton VPN Free', '退款保证机制'],
    originalContribution: '四分类边界矩阵与免费VPN隐私/额度/速度限制核对', tools: ['/tools/refund-check/', '/tools/trial-checklist/'],
    relatedLinks: ['/research/trial-and-refund-study/', '/articles/free-vpn-risks-and-limits/', '/guides/refund/'], commercialPath: null,
    crossSiteOwner: 'vpnchecklist.com', desktopPosition: '顶部导航第7项 + 底部选购指南', mobilePosition: '移动菜单 + 选购快捷入口',
    reviewStatus: '待真人审核', reviewDueAt: '2027-03-27', acceptanceMethod: '检查四类机制未混称免费试用、外部官方来源标注日期',
  },
  {
    topicId: 'A08', group: 'A', groupName: '顶部选购导航', label: '评测方法', order: 8,
    primaryKeyword: 'VPN评测方法', secondaryKeywords: ['证据等级', 'VPN测试标准'],
    representativeQuery: '本站的试用清单、数据和“未测试”标准如何制定', userTask: '理解样本范围、证据等级、缺失处理与商业独立性承诺',
    evidenceId: 'EV-METHOD-V1', canonicalUrl: '/methodology/', pageType: 'methodology', depth: 'S', priority: 'P0',
    subtopics: ['四类来源区分', '项目方确认 vs 本站实测', '证据覆盖率分母', '商业隔离测试'], entities: ['评测规范', '证据分级'],
    originalContribution: '完整公开“未知不填零、未测不标败、关闭推广结果不变”工程标准', tools: ['/tools/trial-checklist/'],
    relatedLinks: ['/research/', '/editorial-policy/', '/disclosure/'], commercialPath: null,
    crossSiteOwner: 'vpnchecklist.com', desktopPosition: '顶部导航第8项 + 底部选购指南', mobilePosition: '移动菜单 + 选购快捷入口',
    reviewStatus: '待真人审核', reviewDueAt: '2027-03-27', acceptanceMethod: '验证来源属性划分清晰、无虚构实测数据声明',
  },

  // Group B — 8 Usage Scenes
  {
    topicId: 'B01', group: 'B', groupName: '使用场景', label: '手机使用', order: 1,
    primaryKeyword: '手机VPN', secondaryKeywords: ['手机VPN试用', 'Android VPN', 'iOS VPN'],
    representativeQuery: '手机试用VPN要检查哪些权限和订阅渠道', userTask: '完成Android/iOS设备兼容、切网重连及应用商店订阅检查',
    evidenceId: 'EV-SCENE-B01', canonicalUrl: '/scenes/mobile/', pageType: 'scene', depth: 'S', priority: 'P0',
    subtopics: ['Android ABI 与后台保活', 'iOS 商店地区与内购', 'Wi-Fi/蜂窝切换'], entities: ['iOS', 'Android', 'App Store', 'Google Play'],
    originalContribution: '双平台试用核对表与锁屏中断/后台限制排查路径', tools: ['/tools/trial-checklist/', '/tools/trial-notes/'],
    relatedLinks: ['/clients/', '/guides/cancel-subscription/', '/guides/connection-test/'], commercialPath: null,
    crossSiteOwner: 'vpnchecklist.com', desktopPosition: '4×2场景卡第1排第1格', mobilePosition: '双列场景卡第1格',
    reviewStatus: '待真人审核', reviewDueAt: '2027-03-27', acceptanceMethod: '检查桌面4×2与移动双列可见且链接正常',
  },
  {
    topicId: 'B02', group: 'B', groupName: '使用场景', label: '电脑使用', order: 2,
    primaryKeyword: '电脑VPN', secondaryKeywords: ['Windows VPN', 'macOS VPN', 'Linux VPN'],
    representativeQuery: 'Windows和macOS电脑试用VPN检查什么', userTask: '核对桌面客户端来源、系统架构、系统代理与TUN差异',
    evidenceId: 'EV-SCENE-B02', canonicalUrl: '/scenes/desktop/', pageType: 'scene', depth: 'S', priority: 'P0',
    subtopics: ['x64/ARM64架构匹配', '系统代理与TUN作用范围', '退出恢复网络设置'], entities: ['Windows', 'macOS', 'Linux'],
    originalContribution: '三系统安装包核对步骤与退出客户端网络回退检查', tools: ['/tools/trial-checklist/', '/tools/trial-notes/'],
    relatedLinks: ['/clients/', '/guides/kill-switch/', '/guides/connection-test/'], commercialPath: null,
    crossSiteOwner: 'vpnchecklist.com', desktopPosition: '4×2场景卡第1排第2格', mobilePosition: '双列场景卡第2格',
    reviewStatus: '待真人审核', reviewDueAt: '2027-03-27', acceptanceMethod: '检查桌面4×2与移动双列可见且链接正常',
  },
  {
    topicId: 'B03', group: 'B', groupName: '使用场景', label: '多设备', order: 3,
    primaryKeyword: 'VPN多设备', secondaryKeywords: ['VPN设备限制', '一个VPN可以连接几台设备'],
    representativeQuery: '不限设备数量等于不限同时在线吗', userTask: '区分安装设备数、同时在线、来源IP与账号共享限制',
    evidenceId: 'EV-SCENE-B03', canonicalUrl: '/scenes/multi-device/', pageType: 'scene', depth: 'A', priority: 'P1',
    subtopics: ['五维度设备口径', '家庭共用条款核对', '客户端跨端授权'], entities: ['设备限制', '并发连接'],
    originalContribution: '设备/在线/IP/并发/共享五列核查模板', tools: ['/tools/trial-checklist/', '/compare/'],
    relatedLinks: ['/scenes/router/', '/pricing/', '/research/multi-device-study/'], commercialPath: null,
    crossSiteOwner: 'vpnchecklist.com', desktopPosition: '4×2场景卡第1排第3格', mobilePosition: '双列场景卡第3格',
    reviewStatus: '待真人审核', reviewDueAt: '2027-03-27', acceptanceMethod: '检查五列口径解释清晰，不将未知推为无限',
  },
  {
    topicId: 'B04', group: 'B', groupName: '使用场景', label: '路由器', order: 4,
    primaryKeyword: '路由器VPN', secondaryKeywords: ['OpenWrt插件', '软路由兼容'],
    representativeQuery: '购买前怎么确认路由器能否兼容', userTask: '核对路由器固件、架构、存储空间、防火墙依赖及回退能力',
    evidenceId: 'EV-SCENE-B04', canonicalUrl: '/scenes/router/', pageType: 'scene', depth: 'S', priority: 'P1',
    subtopics: ['OpenWrt分支与依赖', '原厂固件限制', '配置备份与恢复'], entities: ['OpenClash', 'PassWall2', 'Nikki', 'HomeProxy'],
    originalContribution: '路由器安装前预检表与无备份停止原则', tools: ['/tools/trial-checklist/'],
    relatedLinks: ['/clients/', '/scenes/multi-device/', '/guides/connection-test/'], commercialPath: null,
    crossSiteOwner: 'vpnchecklist.com', desktopPosition: '4×2场景卡第1排第4格', mobilePosition: '双列场景卡第4格',
    reviewStatus: '待真人审核', reviewDueAt: '2027-03-27', acceptanceMethod: '检查无未证实性能承诺，链接客户端工具正确',
  },
  {
    topicId: 'B05', group: 'B', groupName: '使用场景', label: '远程办公', order: 5,
    primaryKeyword: '远程办公VPN', secondaryKeywords: ['办公网络试用', '组织网络合规'],
    representativeQuery: '远程办公试用网络服务要注意什么', userTask: '确认组织合规、受管设备策略、断开重连及业务可用性',
    evidenceId: 'EV-SCENE-B05', canonicalUrl: '/scenes/remote-work/', pageType: 'scene', depth: 'A', priority: 'P1',
    subtopics: ['企业安全合规边界', '内网冲突与分流', '工作时段连续观察'], entities: ['远程办公', '受管设备'],
    originalContribution: '办公场景“合规先于连接”双层核验表', tools: ['/tools/trial-checklist/', '/tools/trial-notes/'],
    relatedLinks: ['/guides/privacy/', '/guides/kill-switch/', '/scenes/meeting/'], commercialPath: null,
    crossSiteOwner: 'vpnchecklist.com', desktopPosition: '4×2场景卡第2排第1格', mobilePosition: '双列场景卡第5格',
    reviewStatus: '待真人审核', reviewDueAt: '2027-03-27', acceptanceMethod: '检查合规警示明确，可跳转试用笔记',
  },
  {
    topicId: 'B06', group: 'B', groupName: '使用场景', label: '视频会议', order: 6,
    primaryKeyword: '视频会议网络', secondaryKeywords: ['延迟抖动丢包', '会议卡顿排查'],
    representativeQuery: '视频会议卡顿应该记录哪些指标', userTask: '区分延迟、抖动、丢包与上下行对音视频通话的影响',
    evidenceId: 'EV-SCENE-B06', canonicalUrl: '/scenes/meeting/', pageType: 'scene', depth: 'A', priority: 'P1',
    subtopics: ['延迟/抖动/丢包区别', '上行带宽的重要性', '会议时段记录单'], entities: ['RTC音视频', 'RTT', 'Jitter'],
    originalContribution: '非技术用户可读的视频会议多指标记录模板', tools: ['/tools/trial-notes/', '/tools/trial-checklist/'],
    relatedLinks: ['/guides/connection-test/', '/articles/latency-jitter-packet-loss/'], commercialPath: null,
    crossSiteOwner: 'vpnchecklist.com', desktopPosition: '4×2场景卡第2排第2格', mobilePosition: '双列场景卡第6格',
    reviewStatus: '待真人审核', reviewDueAt: '2027-03-27', acceptanceMethod: '检查指标定义准确，不含虚假测速数据',
  },
  {
    topicId: 'B07', group: 'B', groupName: '使用场景', label: '在线观影', order: 7,
    primaryKeyword: '在线观影网络', secondaryKeywords: ['流媒体缓冲排查', '账号地区限制'],
    representativeQuery: '在线观影体验不佳要核对哪些条件', userTask: '核对带宽条件、平台地区授权与账号资格，不承诺绕过规则',
    evidenceId: 'EV-SCENE-B07', canonicalUrl: '/scenes/streaming/', pageType: 'scene', depth: 'A', priority: 'P1',
    subtopics: ['平台支持与账号资格', '高峰吞吐观察', '版权与规则边界'], entities: ['流媒体', '吞吐量'],
    originalContribution: '区分网页可达、账号可登录与持续播放三层验证口径', tools: ['/tools/trial-notes/', '/tools/cost/'],
    relatedLinks: ['/guides/connection-test/', '/scenes/light-use/'], commercialPath: null,
    crossSiteOwner: 'vpnchecklist.com', desktopPosition: '4×2场景卡第2排第3格', mobilePosition: '双列场景卡第7格',
    reviewStatus: '待真人审核', reviewDueAt: '2027-03-27', acceptanceMethod: '断言无承诺绕过平台规则文案',
  },
  {
    topicId: 'B08', group: 'B', groupName: '使用场景', label: '轻度使用', order: 8,
    primaryKeyword: '轻度使用VPN', secondaryKeywords: ['备用机场', '按量流量包'],
    representativeQuery: '偶尔用一次怎么选计费周期最省钱', userTask: '比较低频月付、一次性流量包与合规免费版真实支出',
    evidenceId: 'EV-SCENE-B08', canonicalUrl: '/scenes/light-use/', pageType: 'scene', depth: 'A', priority: 'P1',
    subtopics: ['一次性总量包与年付月刷', '过期清零与闲置成本', '免费方案适用边界'], entities: ['一次性套餐', '永久流量包'],
    originalContribution: '按真实使用月数比较年付浪费 vs 一次性流量包模型', tools: ['/tools/cost/', '/free-vs-paid/'],
    relatedLinks: ['/brands/guangsuyun/', '/pricing/', '/articles/monthly-vs-annual-math/'], commercialPath: null,
    crossSiteOwner: 'vpnchecklist.com', desktopPosition: '4×2场景卡第2排第4格', mobilePosition: '双列场景卡第8格',
    reviewStatus: '待真人审核', reviewDueAt: '2027-03-27', acceptanceMethod: '检查费用对比准确、无强制导流',
  },

  // Group C — 8 Trial & Review Knowledge Topics
  {
    topicId: 'C01', group: 'C', groupName: '试用与评测知识', label: '隐私政策', order: 1,
    primaryKeyword: 'VPN隐私政策', secondaryKeywords: ['如何阅读VPN隐私政策', 'VPN安全吗'],
    representativeQuery: '普通读者怎么快速读懂第三方VPN隐私政策', userTask: '核对数据收集范围、保存期限、第三方共享与司法管辖',
    evidenceId: 'EV-GUIDE-C01', canonicalUrl: '/guides/privacy/', pageType: 'guide', depth: 'S+', priority: 'P0',
    subtopics: ['连接日志 vs 使用日志', '数据保留与共享对象', '适用日期与权限'], entities: ['隐私政策', 'EFF指南'],
    originalContribution: '隐私政策六项必查清单（与本站自身/privacy/严格分离）', tools: ['/tools/trial-checklist/'],
    relatedLinks: ['/guides/no-logs-audit/', '/privacy/', '/guides/kill-switch/'], commercialPath: null,
    crossSiteOwner: 'vpnchecklist.com', desktopPosition: '六步流程第1步知识入口', mobilePosition: '六步流程第1步卡片',
    reviewStatus: '待真人审核', reviewDueAt: '2027-03-27', acceptanceMethod: '确认与本站/privacy/意图清晰分离，无绝对安全宣称',
  },
  {
    topicId: 'C02', group: 'C', groupName: '试用与评测知识', label: '日志审计', order: 2,
    primaryKeyword: 'VPN日志审计', secondaryKeywords: ['VPN无日志', '独立审计报告'],
    representativeQuery: '宣称无日志的VPN怎样看独立审计报告', userTask: '区分营销声明、政策文本与限定范围的独立审计',
    evidenceId: 'EV-GUIDE-C02', canonicalUrl: '/guides/no-logs-audit/', pageType: 'guide', depth: 'S', priority: 'P0',
    subtopics: ['审计机构与委托方', '审计范围与截止日期', '单次审计不代表永久'], entities: ['无日志政策', '独立审计'],
    originalContribution: '审计报告阅读五要素与常见宣传误导反例', tools: ['/tools/trial-checklist/'],
    relatedLinks: ['/guides/privacy/', '/articles/how-to-read-audit-reports/', '/methodology/'], commercialPath: null,
    crossSiteOwner: 'vpnchecklist.com', desktopPosition: '六步流程第6步知识入口', mobilePosition: '六步流程第6步卡片',
    reviewStatus: '待真人审核', reviewDueAt: '2027-03-27', acceptanceMethod: '检查未将单次审计扩大为永久保证',
  },
  {
    topicId: 'C03', group: 'C', groupName: '试用与评测知识', label: '客户端', order: 3,
    primaryKeyword: 'VPN客户端', secondaryKeywords: ['代理客户端大全', 'Clash Verge Rev', 'v2rayN'],
    representativeQuery: '去哪里核对代理与VPN客户端官方来源', userTask: '按平台与格式核对28款常见客户端的来源、授权与版本',
    evidenceId: 'EV-CLIENTS-V4.1', canonicalUrl: '/clients/', pageType: 'hub', depth: 'A', priority: 'P0',
    subtopics: ['六大平台筛选', '28款客户端核对卡', '软件付费与服务费分离'], entities: ['28款客户端实体'],
    originalContribution: '基于客户端知识库V4.1整理的来源核验与兼容检查表（不托管不明包）', tools: ['/tools/trial-checklist/'],
    relatedLinks: ['/scenes/desktop/', '/scenes/mobile/', '/scenes/router/'], commercialPath: null,
    crossSiteOwner: 'vpnchecklist.com（官方来源与试用核对视角）', desktopPosition: '六步流程第2步知识入口', mobilePosition: '六步流程第2步卡片',
    reviewStatus: '待真人审核', reviewDueAt: '2027-03-27', acceptanceMethod: '验证28款实体可筛选、不托管第三方安装包',
  },
  {
    topicId: 'C04', group: 'C', groupName: '试用与评测知识', label: '连接测试', order: 4,
    primaryKeyword: 'VPN连接测试', secondaryKeywords: ['VPN怎么测试', 'VPN稳定性测试', 'VPN测速'],
    representativeQuery: '购买前怎么自己做一次可复核的连接测试', userTask: '按固定环境、时段和成功标准记录多次执行结果',
    evidenceId: 'EV-GUIDE-C04', canonicalUrl: '/guides/connection-test/', pageType: 'guide', depth: 'S', priority: 'P0',
    subtopics: ['环境与时区记录', '成功率分母口径', '异常归因分类'], entities: ['连接测试', '成功率公式'],
    originalContribution: '成功率=成功÷(成功+失败)与未执行另列的可复用记录规范', tools: ['/tools/trial-notes/', '/tools/trial-checklist/'],
    relatedLinks: ['/scenes/meeting/', '/articles/latency-jitter-packet-loss/', '/research/multi-device-study/'], commercialPath: null,
    crossSiteOwner: 'vpnchecklist.com', desktopPosition: '六步流程第3步知识入口', mobilePosition: '六步流程第3步卡片',
    reviewStatus: '待真人审核', reviewDueAt: '2027-03-27', acceptanceMethod: '检查区分个人记录与本站实测',
  },
  {
    topicId: 'C05', group: 'C', groupName: '试用与评测知识', label: '断线保护', order: 5,
    primaryKeyword: 'VPN断线保护', secondaryKeywords: ['VPN Kill Switch', '断网保护限制'],
    representativeQuery: 'Kill Switch断线保护的原理和局限是什么', userTask: '核对适用系统版本、默认状态与局部应用例外',
    evidenceId: 'EV-GUIDE-C05', canonicalUrl: '/guides/kill-switch/', pageType: 'guide', depth: 'S', priority: 'P1',
    subtopics: ['应用级与系统级区别', '启动与休眠窗口盲区', '缺少实测时的保守说明'], entities: ['Kill Switch', '系统防火墙'],
    originalContribution: '四类常见断线保护实现范围与未验证局限提示', tools: ['/tools/trial-checklist/'],
    relatedLinks: ['/guides/privacy/', '/scenes/desktop/', '/scenes/remote-work/'], commercialPath: null,
    crossSiteOwner: 'vpnchecklist.com', desktopPosition: '六步流程第4步知识入口', mobilePosition: '六步流程第4步卡片',
    reviewStatus: '待真人审核', reviewDueAt: '2027-03-27', acceptanceMethod: '检查无未实测绝对防护宣称',
  },
  {
    topicId: 'C06', group: 'C', groupName: '试用与评测知识', label: '取消续费', order: 6,
    primaryKeyword: 'VPN取消订阅', secondaryKeywords: ['VPN自动续费', '取消续费能退款吗'],
    representativeQuery: '官网、Apple和Google Play怎么取消自动续费', userTask: '按实际付款渠道找到对应官方入口，避免只卸载应用',
    evidenceId: 'EV-OFF-CANCEL', canonicalUrl: '/guides/cancel-subscription/', pageType: 'guide', depth: 'S', priority: 'P0',
    subtopics: ['官网后台取消确认', 'Apple账户订阅管理', 'Google Play订阅管理'], entities: ['Apple', 'Google Play', 'Proton VPN'],
    originalContribution: '按当前官方文档核对的三渠道分流操作表与“取消≠退款”警示', tools: ['/tools/refund-check/', '/tools/trial-notes/'],
    relatedLinks: ['/guides/refund/', '/guides/subscription-channels/', '/articles/apple-subscription-management/'], commercialPath: null,
    crossSiteOwner: 'vpnchecklist.com', desktopPosition: '六步流程第5步知识入口', mobilePosition: '六步流程第5步卡片',
    reviewStatus: '待真人审核', reviewDueAt: '2027-03-27', acceptanceMethod: '检查官方入口准确、外链带noopener noreferrer',
  },
  {
    topicId: 'C07', group: 'C', groupName: '试用与评测知识', label: '退款条件', order: 7,
    primaryKeyword: 'VPN退款条件', secondaryKeywords: ['VPN退款', '如何判断VPN退款资格', '机场退款'],
    representativeQuery: '申请VPN退款前必须核对哪些条件和例外', userTask: '核对申请时间、首次与续订区别、套餐范围与证明材料',
    evidenceId: 'EV-OFF-REFUND', canonicalUrl: '/guides/refund/', pageType: 'guide', depth: 'S+', priority: 'P0',
    subtopics: ['时限起算点', '首购 vs 续订例外', '渠道差异与留证'], entities: ['退款保证', 'reportaproblem', 'Google Play 48h'],
    originalContribution: '可交互核对逻辑与六项退款例外清单（不承诺退款成功）', tools: ['/tools/refund-check/', '/tools/cost/'],
    relatedLinks: ['/guides/cancel-subscription/', '/guides/subscription-channels/', '/articles/google-play-refund-guide/'], commercialPath: null,
    crossSiteOwner: 'vpnchecklist.com', desktopPosition: '六步流程第5步知识入口', mobilePosition: '六步流程第5步卡片',
    reviewStatus: '待真人审核', reviewDueAt: '2027-03-27', acceptanceMethod: '检查链接到refund-check且无保证退款文案',
  },
  {
    topicId: 'C08', group: 'C', groupName: '试用与评测知识', label: '订阅渠道', order: 8,
    primaryKeyword: 'VPN订阅渠道', secondaryKeywords: ['VPN订阅管理', '应用商店买VPN'],
    representativeQuery: '直接官网买、Apple商店买、Google Play买有什么区别', userTask: '对比账单管理、币种税费、取消与退款归属差异',
    evidenceId: 'EV-OFF-CHANNELS', canonicalUrl: '/guides/subscription-channels/', pageType: 'guide', depth: 'A', priority: 'P0',
    subtopics: ['官网直购', 'Apple App Store', 'Google Play', '第三方代购风险'], entities: ['订阅渠道'],
    originalContribution: '四渠道权责归属矩阵与混用条款风险反例', tools: ['/tools/refund-check/', '/tools/cost/'],
    relatedLinks: ['/guides/cancel-subscription/', '/guides/refund/', '/articles/apple-subscription-management/'], commercialPath: null,
    crossSiteOwner: 'vpnchecklist.com', desktopPosition: '六步流程第6步知识入口', mobilePosition: '六步流程第6步卡片',
    reviewStatus: '待真人审核', reviewDueAt: '2027-03-27', acceptanceMethod: '检查四渠道规则未混用',
  },
];
