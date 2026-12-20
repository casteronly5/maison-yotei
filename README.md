# MAISON YOTEI — Website

二世谷樺山 · 九席隐世私邸官网（私邸洽购为主，住宿为辅）。架构沿用 OSTAY（静态 HTML + CSS + JS，无需构建，GitHub Pages 部署，Pages CMS 后台），视觉与文案依据《MAISON YOTEI Brand Book 初稿》。

## 结构
```
index.html          首页：风景首屏 → 序 → 两座山 → 樺山（交通示意图）→ 四季 → 九席私邸（楼层剖面交互 + 价目表）
                    → 顶层私邸 → 一日 → 酒店式管理 → 业主与托管 → 私人洽购 → 区域指南 → 咨询（洽购 / 住宿）
residence.html      私邸详情页（#1a #1b #2a #2c #2d #3a #3c #3d #penthouse）
legal.html          物业概要 / 隐私政策 / 网站使用条款 / Cookie 政策 / 运营公司（#privacy #terms #cookies #company）
style.css           样式（品牌色：金 #8D682F / 暖白 #F2EDE4 / 浅木 #B69A84 / 石粉 #E8CDC5 / 深棕 #302B27）
script.js           多语言、内容渲染、表单、动效
content/site.json        页面文字（简 / 繁 / 日 / 英）+ 图片与联系方式设置
content/residences.json  户型资料与图集（四种语言）
content/legal.json       法律页面文字（四种语言）
assets/img/sizes.json    图片原始尺寸——页面按每张图自身比例显示，不做强行裁切（换图后需重新生成）
assets/brand/       矢量 logo（lockup / mark / wordmark），颜色随文字色变化
assets/img/         效果图、风景照、Brand Book 概念图（网页压缩版）
.pages.yml          Pages CMS 后台配置
```

## 动效
开场 logo 动画（每次会话一次）· 首屏风景轮播 + 缓慢推镜 + 飘雪 · Lenis 平滑滚动 · 标题逐字/逐词浮现（中日文标点不落行首）· 图片幕布展开 + 视差 · 四季横向固定滚动（手机为滑动）· 自定义光标（View / Discover）· 页面切换幕布 · 户型数字计数 · 胶片颗粒。
系统设置为「减少动态效果」时自动关闭全部动效。

## 多语言
- 支持 `zh-Hans`、`zh-Hant`、`ja`、`en`；默认跟随浏览器语言，可在 `settings.default_lang` 固定。
- 链接可指定语言，例如 `index.html?lang=ja`。

## 后台（Pages CMS）
1. 打开 https://app.pagescms.org ，用有本仓库权限的 GitHub 账号登录，选择本仓库。
2. 「Page content」改页面文字与图片，「Residences」改户型资料与图集。
3. 保存后自动提交到 GitHub，约 1 分钟后网站更新。

## 上线前待确认
- 内容依据《Brand Book 初稿》（33 页，资料依据：项目运营提案 2026.12.03）。物业概要中的空白项（敷地面积、结构、设计施工、卖方、交易形式、宅建执照编号、管理费等）须在正式公开前补齐——在日本介绍出售物业属于不动产广告，需标明交易形式与执照编号。
- 销售邮箱未提供，目前咨询统一发往 stay@maisonyotei.com（占位）。
- 联系邮箱 `stay@maisonyotei.com` 为占位；Formspree 表单 ID 未填（未填时表单会打开访客邮箱）。
- 平面图：Brand Book 注明 9.29 方案与现售户型有差异、不能作为交付依据，网站暂不放平面图。
- 已移除 Brand Book 中的 AI 概念图；春夏秋三张为日本山地四季意象照（非现场），页脚与条款已注明，开业后替换为实拍。
- 法律页面为草案：公司所在地、旅馆业许可编号待补；正式上线前请法务/行政书士确认条款与管辖法院。若开放在线支付，需另加「特定商取引法に基づく表記」。
- 外观效果图 exterior-01 / 03 招牌仍为旧名，暂未使用。
- 风景照片来自 Unsplash，出处见 `assets/img/CREDITS.md`。
