# MAISON YOTEI — Website

二世古樺山 · 私邸酒店官网。架构沿用 OSTAY（静态 HTML + CSS + JS，无需构建，GitHub Pages 部署，Pages CMS 后台），视觉与文案依据《MAISON YOTEI Brand Book 初稿》。

## 结构
```
index.html          首页：风景首屏 → 远方亦是归处 → 羊蹄山 → 同行各自在 → 樺山四季（横向滚动）
                    → 建筑 → 户型（1–3 卧，九种户型）→ 餐桌 → 材料 → 汤池 → 款待 → 交通 → 业主合作 → 咨询
residence.html      户型详情页（#one-bedroom | #two-bedroom | #three-bedroom）
legal.html          隐私政策 / 网站使用条款 / Cookie 政策 / 运营公司（#privacy #terms #cookies #company）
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
- 联系邮箱 `stay@maisonyotei.com` 为占位；Formspree 表单 ID 未填（未填时表单会打开访客邮箱）。
- 各户型面积、间数、可住人数、平面图尚未提供，页面暂不显示。
- 汤池/桑拿段落依据效果图撰写，需与客户确认是否为公共设施。
- 已移除 Brand Book 中的 AI 概念图；春夏秋三张为日本山地四季意象照（非现场），页脚与条款已注明，开业后替换为实拍。
- 法律页面为草案：公司所在地、旅馆业许可编号待补；正式上线前请法务/行政书士确认条款与管辖法院。若开放在线支付，需另加「特定商取引法に基づく表記」。
- 外观效果图 exterior-01 / 03 招牌仍为旧名，暂未使用。
- 风景照片来自 Unsplash，出处见 `assets/img/CREDITS.md`。
