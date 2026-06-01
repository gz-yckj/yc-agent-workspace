第一步：信息源配置（Source Layer）
1. RSS Feed 爬取 — 用 feedparser 定时拉取行业博客/新闻 RSS
2. Web Scraper — Playwright/Puppeteer 抓取静态页面内容
3. API 对接 — 调用新闻 API（NewsAPI/Google News）、社媒 API（微博开放平台/知乎热榜）
4. Newsletter 解析 — IMAP 收件箱监控，提取邮件正文
5. 社交媒体监控 — Twitter/X、Reddit 热门话题抓取

第二步：内容标准化（Normalization Layer）
每个源通过对应 Adapter 转换为统一 NewsItem 结构：
{
  sourceType: "rss" | "web" | "api" | "newsletter" | "social",
  rawContent: string,
  fetchedAt: timestamp,
  sourceUrl: string
}

Normalizer 处理：HTML→Markdown、去重（SimHash）、语言检测（中文优先排序）

第三步：结构化输出
最终输出 NewsItem[]，每个 NewsItem 包含：
{
  id: string（内容指纹 SHA256）
  title: string
  summary: string（200字内摘要）
  content: string（全文）
  source: { name, url, type, fetchTime }
  tags: string[]（自动打标签）
  priority: number（中文内容 +1 权重）
  publishedAt: timestamp
}

第四步：调度策略
- 定时爬取：RSS/API 每 30 分钟，Web 页面每 2 小时
- 增量更新：只获取未处理的新闻
- 失败重试：3次指数退避
- 速率限制：每个源每秒 1 请求
