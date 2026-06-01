---
name: web-search
description: Search the web using DuckDuckGo's API. Returns clean results (text/markdown/JSON) for web, news, images, and videos. Supports time range, region, safe search, and image/video filters. Use for research, fact-checking, news, market intelligence.
---

# Web Search

Search the web using DuckDuckGo's API. No API key needed.

## Prerequisites
```bash
pip install duckduckgo-search
```

## Command Template

```bash
python scripts/search.py "<query>" [options]
```

### Essential Options
| Option | Purpose | Example |
|--------|---------|---------|
| `-t, --type` | Search type | `web`, `news`, `images`, `videos` |
| `-n, --max-results` | Result count | `--max-results 20` (default: 10) |
| `--time-range` | Recency | `d` (day), `w` (week), `m` (month), `y` (year) |
| `-r, --region` | Region code | `us-en`, `de-de`, `wt-wt` |
| `--safe-search` | Filtering | `on`, `moderate`, `off` |
| `-f, --format` | Output format | `text` (default), `markdown`, `json` |
| `-o, --output` | Save to file | `--output results.md` |

### Image-specific
`--image-size` (Small/Medium/Large/Wallpaper), `--image-color` (Red/Blue/Green…), `--image-type` (photo/clipart/gif/transparent/line), `--image-layout` (Square/Tall/Wide)

### Video-specific
`--video-duration` (short/medium/long), `--video-resolution` (high/standard)

## Quick Examples

### Web search
```bash
python scripts/search.py "python asyncio tutorial"
```
Returns: title, URL, description. 10 results by default.

### Recent news
```bash
python scripts/search.py "AI regulation" --type news --time-range w --max-results 15 --format markdown
```

### Image search with filters
```bash
python scripts/search.py "product photography" --type images --image-size Large --image-type photo --max-results 20
```

### Video search
```bash
python scripts/search.py "bluetooth earphone review" --type videos --video-duration medium
```

### Combine multiple searches for research
```bash
python scripts/search.py "topic" --max-results 15 -o overview.txt
python scripts/search.py "topic" --type news --time-range m -o news.txt
python scripts/search.py "topic" --type images --max-results 20 -o images.txt
```

## Output Formats

**Text** (default): numbered list with title/URL/description
**Markdown**: formatted with headers and links
**JSON**: structured data for programmatic processing

## Best Practices

1. Be specific — clear queries get better results
2. Use `--time-range` for current information
3. Start with 10-20 results, increase if needed
4. Use `--output` to preserve results
5. JSON format for automation

## Troubleshooting

| Issue | Fix |
|-------|-----|
| "Missing dependency" | `pip install duckduckgo-search` |
| No results | Broaden query or remove time filter |
| Timeout | Retry after a moment |
| Rate limited | Space out requests |

Full help: `python scripts/search.py --help`
