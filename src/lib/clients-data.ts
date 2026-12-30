/**
 * 28 Structured Proxy Client Verification Cards (derived from Clients KB V4.1).
 * Only records official verification tasks & caveats — NEVER hosts unknown binaries.
 */

export interface ClientEntity {
  clientId: string;
  name: string;
  slug: string;
  platforms: Array<'Windows' | 'macOS' | 'Linux' | 'Android' | 'iOS' | 'Router'>;
  primaryQuestion: string;
  keyCheck: string;
  checkAnswer: string;
  pricingNote: string;
  coreEcosystem: string;
  sourceStatus: '核对方法已就绪' | '待逐版复核';
  officialEntryNote: string;
}

export const CLIENT_ENTITIES: ClientEntity[] = [
  { clientId: 'C01', name: 'Clash Verge Rev', slug: 'clash-verge-rev', platforms: ['Windows', 'macOS', 'Linux'], primaryQuestion: 'Windows 安装包怎么选 x64 还是 ARM64？', keyCheck: 'x64 与 ARM64 架构核对', checkAnswer: '先核对系统架构与安装文档，文件后缀相同也可能面向不同处理器。', pricingNote: '开源免费（核对项目仓库）', coreEcosystem: 'Mihomo / Clash YAML', sourceStatus: '核对方法已就绪', officialEntryNote: 'clashverge.dev/install.html（实施前复核）' },
  { clientId: 'C02', name: 'v2rayN', slug: 'v2rayn', platforms: ['Windows', 'Linux'], primaryQuestion: '多核心版本有什么区别？', keyCheck: '桌面界面与核心程序分离', checkAnswer: '将界面版本、随附组件和实际调用核心分别记录，不凭压缩包大小推断功能。', pricingNote: '开源免费（核对发行列表）', coreEcosystem: '多核心 / Xray / sing-box', sourceStatus: '核对方法已就绪', officialEntryNote: 'github.com/2dust/v2rayN/releases' },
  { clientId: 'C03', name: 'FlClash', slug: 'flclash', platforms: ['Windows', 'macOS', 'Linux', 'Android'], primaryQuestion: '手机和电脑配置能通用吗？', keyCheck: '跨端配置与路径差异', checkAnswer: '先对照格式、路径和平台专属项，分开验证“能读取”与“能运行”。', pricingNote: '开源免费（核对发布渠道）', coreEcosystem: 'Mihomo / Clash 配置', sourceStatus: '待逐版复核', officialEntryNote: '请从项目维护者官方仓库核对' },
  { clientId: 'C04', name: 'Clash Nyanpasu', slug: 'clash-nyanpasu', platforms: ['Windows', 'macOS', 'Linux'], primaryQuestion: '更新前要备份什么？', keyCheck: '原始配置与本地增强项', checkAnswer: '分别保存原始配置和本地增强内容，确认新版本继承范围。', pricingNote: '开源免费（核对发布渠道）', coreEcosystem: '桌面增强 / Mihomo', sourceStatus: '待逐版复核', officialEntryNote: '请从官方仓库确认迁移公告' },
  { clientId: 'C05', name: 'Hiddify', slug: 'hiddify', platforms: ['Windows', 'macOS', 'Linux', 'Android', 'iOS'], primaryQuestion: '导入成功为什么没有可用项？', keyCheck: '输入类型与解析结果', checkAnswer: '收到内容、解析成功和生成有效条目分别核对，无条目不直接等于服务停运。', pricingNote: '开源免费（核对商店地区）', coreEcosystem: '跨平台多协议', sourceStatus: '待逐版复核', officialEntryNote: '按设备核对官方渠道与开发者' },
  { clientId: 'C06', name: 'Karing', slug: 'karing', platforms: ['Windows', 'macOS', 'Android', 'iOS'], primaryQuestion: '多个订阅怎么区分？', keyCheck: '同名配置来源标识', checkAnswer: '核对来源标识、更新时间和当前启用项，不依赖同名标签识别。', pricingNote: '软件许可与服务费分开核实', coreEcosystem: 'sing-box 生态', sourceStatus: '待逐版复核', officialEntryNote: '按官方说明核对多订阅规则' },
  { clientId: 'C07', name: 'Clash Mi', slug: 'clash-mi', platforms: ['Windows', 'macOS', 'Android', 'iOS'], primaryQuestion: '能直接使用 Clash 配置吗？', keyCheck: 'YAML 字段兼容性', checkAnswer: '同为 YAML 只说明表示格式相同，仍需核对内核与客户端字段支持。', pricingNote: '按实际发行渠道核对', coreEcosystem: 'Mihomo / YAML', sourceStatus: '待逐版复核', officialEntryNote: '查对官方格式支持说明' },
  { clientId: 'C08', name: 'Clash Party', slug: 'clash-party', platforms: ['Windows', 'macOS', 'Linux'], primaryQuestion: '旧版改名后如何迁移？', keyCheck: '旧项目名与新仓库确认', checkAnswer: '先查维护者发布的迁移声明，再对照旧配置目录与导入范围。', pricingNote: '开源免费（核对发布渠道）', coreEcosystem: '桌面覆写 / Mihomo', sourceStatus: '待逐版复核', officialEntryNote: '确认仓库更名声明避免仿冒' },
  { clientId: 'C09', name: 'v2rayNG', slug: 'v2rayng', platforms: ['Android'], primaryQuestion: '安卓 APK 版本怎么选？', keyCheck: 'CPU ABI 与包名签名', checkAnswer: '优先核对来源、包名、系统要求和处理器 ABI，不安装未知来源同名包。', pricingNote: '开源免费（核对发行者）', coreEcosystem: 'Xray / v2fly', sourceStatus: '核对方法已就绪', officialEntryNote: 'github.com/2dust/v2rayNG/releases' },
  { clientId: 'C10', name: 'Clash Meta for Android', slug: 'clash-meta-for-android', platforms: ['Android'], primaryQuestion: '安卓 VPN 权限怎么检查？', keyCheck: '后台限制与 VPN 占用', checkAnswer: '分开核对系统授权、其他网络应用占用和锁屏后台策略。', pricingNote: '开源免费（核对发行者）', coreEcosystem: 'Android / Mihomo', sourceStatus: '待逐版复核', officialEntryNote: '核对官方仓库与包签名' },
  { clientId: 'C11', name: 'NekoBox for Android', slug: 'nekobox-android', platforms: ['Android'], primaryQuestion: '还在维护吗？', keyCheck: '归档状态与替代迁移', checkAnswer: '以原仓库归档提示、公告和最后发布记录判断，可下载不代表仍维护。', pricingNote: '开源历史项目（核实维护状态）', coreEcosystem: '历史 Android 代理', sourceStatus: '待逐版复核', officialEntryNote: '安装前重点核实归档与安全风险' },
  { clientId: 'C12', name: 'sing-box for Android', slug: 'sing-box-android', platforms: ['Android'], primaryQuestion: '与命令行版有什么区别？', keyCheck: 'SFA 图形版配置校验', checkAnswer: '区分图形管理界面和核心版本，再核对配置字段及系统权限。', pricingNote: '开源免费（核对商店/仓库）', coreEcosystem: 'sing-box 官方客户端', sourceStatus: '待逐版复核', officialEntryNote: 'sing-box.sagernet.org（实施前复核）' },
  { clientId: 'C13', name: 'Shadowrocket', slug: 'shadowrocket', platforms: ['iOS'], primaryQuestion: '购买后还需要另外订阅服务吗？', keyCheck: '软件买断与服务账单分离', checkAnswer: 'App Store 应用价格仅购买客户端工具本身，不包含第三方网络服务订阅。', pricingNote: 'App Store 付费应用（按地区计价）', coreEcosystem: 'iOS 规则代理', sourceStatus: '核对方法已就绪', officialEntryNote: '核对 App Store 开发者与商店地区' },
  { clientId: 'C14', name: 'Stash', slug: 'stash', platforms: ['iOS', 'macOS'], primaryQuestion: '覆写与原始配置有什么区别？', keyCheck: '刷新前后本地修改留存', checkAnswer: '将订阅原文和本地覆写分开检查，核实更新时是否保留设置。', pricingNote: 'Apple 生态付费软件（按地区计价）', coreEcosystem: 'Clash 风格规则', sourceStatus: '待逐版复核', officialEntryNote: '核对官方开发者及购买版本' },
  { clientId: 'C15', name: 'Quantumult X', slug: 'quantumult-x', platforms: ['iOS'], primaryQuestion: '如何核对规则资源版本？', keyCheck: '资源更新时间台账', checkAnswer: '分别记录应用版本、远程规则和本地副本更新时间。', pricingNote: 'App Store 付费软件（按地区计价）', coreEcosystem: '规则/重写/DNS', sourceStatus: '待逐版复核', officialEntryNote: '核对商店地区与内购说明' },
  { clientId: 'C16', name: 'Surge 5', slug: 'surge-ios', platforms: ['iOS'], primaryQuestion: '和 Mac 版授权通用吗？', keyCheck: '跨平台独立授权条款', checkAnswer: '分别核对移动和桌面产品许可，设备间联动不代表共享许可证。', pricingNote: '付费授权/订阅维护（查官方条款）', coreEcosystem: 'iOS 网络诊断与代理', sourceStatus: '核对方法已就绪', officialEntryNote: 'kb.nssurge.com/surge-knowledge-base/license/pre-sale' },
  { clientId: 'C17', name: 'sing-box for iOS', slug: 'sing-box-ios', platforms: ['iOS'], primaryQuestion: '在哪里查看官方分发渠道？', keyCheck: 'SFI 商店开发者身份', checkAnswer: '某地区商店未显示不能推断全球下架，须核对开发者身份与分发地区。', pricingNote: '核对对应地区商店条款', coreEcosystem: 'sing-box Apple 原生', sourceStatus: '待逐版复核', officialEntryNote: '按官方目录核实分发地区' },
  { clientId: 'C18', name: 'Streisand', slug: 'streisand', platforms: ['iOS'], primaryQuestion: '支持哪些配置输入类型？', keyCheck: '单条目与整份配置识别', checkAnswer: '分别确认手动条目、整份配置与订阅来源，某协议可用不代表全部格式支持。', pricingNote: '核对商店页与内购条款', coreEcosystem: '多协议 Apple 客户端', sourceStatus: '待逐版复核', officialEntryNote: '核对商店开发者信息' },
  { clientId: 'C19', name: 'Potatso', slug: 'potatso', platforms: ['iOS'], primaryQuestion: '旧教程现在还适用吗？', keyCheck: '版本差异与内购变化', checkAnswer: '对照旧教程日期与当前版本记录，收费项及菜单变化需单独核实。', pricingNote: '核对内购/订阅条款', coreEcosystem: '历史 iOS 代理工具', sourceStatus: '待逐版复核', officialEntryNote: '核对 App Store 现行说明' },
  { clientId: 'C20', name: 'OneClick', slug: 'oneclick', platforms: ['iOS', 'Android'], primaryQuestion: '如何区分同名应用？', keyCheck: '产品 ID 与开发者消歧', checkAnswer: '搜索出现多个同名结果时，先核对开发者与产品 ID，切勿盲装。', pricingNote: '按对应商店项目核实', coreEcosystem: '轻量代理工具', sourceStatus: '待逐版复核', officialEntryNote: '务必查对开发者 ID' },
  { clientId: 'C21', name: 'Surge Mac', slug: 'surge-mac', platforms: ['macOS'], primaryQuestion: '更新服务到期后还能用吗？', keyCheck: '许可使用权与更新资格区分', checkAnswer: '已授权版本使用权与后续新版本更新资格分开，按购买时官方 FAQ 核对。', pricingNote: '买断+可选更新维护（查官方条款）', coreEcosystem: 'macOS 桌面网络调试', sourceStatus: '核对方法已就绪', officialEntryNote: 'kb.nssurge.com/surge-knowledge-base/license/pre-sale' },
  { clientId: 'C22', name: 'sing-box for macOS', slug: 'sing-box-macos', platforms: ['macOS'], primaryQuestion: '安装包和命令行怎么区分？', keyCheck: '图形客户端与核心区分', checkAnswer: '按发布渠道、芯片架构和应用类型核对，勿将命令行核心当作图形软件。', pricingNote: '核对官方发行说明', coreEcosystem: 'sing-box macOS 原生', sourceStatus: '待逐版复核', officialEntryNote: '核对 Apple 原生分发页' },
  { clientId: 'C23', name: 'v2rayA', slug: 'v2raya', platforms: ['Linux', 'Router'], primaryQuestion: '管理页面和后台服务有何区别？', keyCheck: 'Web 界面与后台守护状态', checkAnswer: '管理页能打开只说明前端可达，另需检查后台服务进程、版本与日志。', pricingNote: '开源免费', coreEcosystem: 'Linux / 透明代理', sourceStatus: '待逐版复核', officialEntryNote: '核对官方文档与发行源' },
  { clientId: 'C24', name: 'sing-box for Desktop', slug: 'sing-box-desktop', platforms: ['Windows', 'macOS', 'Linux'], primaryQuestion: '与核心包如何辨别？', keyCheck: '发行资产命名核查', checkAnswer: '源码包、命令行核心与桌面安装包需分别识别，按目标平台确认。', pricingNote: '核对官方发行资产', coreEcosystem: 'sing-box 桌面端', sourceStatus: '待逐版复核', officialEntryNote: '核对官方目录说明' },
  { clientId: 'C25', name: 'OpenClash', slug: 'openclash', platforms: ['Router'], primaryQuestion: '安装前要检查哪些依赖？', keyCheck: '固件架构、空间与防火墙依赖', checkAnswer: '先记录固件版本、包管理器、架构与可用空间，确认可回退再做变更。', pricingNote: '开源免费（软路由插件）', coreEcosystem: 'OpenWrt / Mihomo', sourceStatus: '待逐版复核', officialEntryNote: '核对官方 README 依赖表' },
  { clientId: 'C26', name: 'PassWall2', slug: 'passwall2', platforms: ['Router'], primaryQuestion: '插件和核心需要分别更新吗？', keyCheck: 'LuCI 与后端核心版本', checkAnswer: '界面包、插件包和核心程序分别登记版本，按发行说明检查组合兼容。', pricingNote: '开源免费（软路由插件）', coreEcosystem: 'OpenWrt / 多核心', sourceStatus: '待逐版复核', officialEntryNote: '核对软件源与依赖说明' },
  { clientId: 'C27', name: 'Nikki', slug: 'nikki', platforms: ['Router'], primaryQuestion: '哪些固件符合要求？', keyCheck: 'OpenWrt 分支与 nftables/防火墙', checkAnswer: '从目标发行版要求逐项核对内核及防火墙组件，不套用旧文章版本。', pricingNote: '开源免费（软路由插件）', coreEcosystem: 'OpenWrt / Mihomo', sourceStatus: '待逐版复核', officialEntryNote: '核对仓库 README 元数据' },
  { clientId: 'C28', name: 'HomeProxy', slug: 'homeproxy', platforms: ['Router'], primaryQuestion: '能否在当前固件上安装？', keyCheck: '固件分支与软件源匹配', checkAnswer: '同架构不保证跨固件分支兼容，须核对软件源清单和包依赖。', pricingNote: '开源免费（ImmortalWrt 生态）', coreEcosystem: 'OpenWrt / sing-box', sourceStatus: '待逐版复核', officialEntryNote: '核对固件源与依赖清单' },
];
