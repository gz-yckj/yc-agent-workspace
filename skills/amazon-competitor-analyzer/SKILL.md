---
name: amazon-competitor-analyzer
description: Scrapes Amazon product data from ASINs using BrowserAct API. Extracts titles, prices, ratings, reviews, specs. Performs competitive analysis including multi-dimensional comparison, moat identification, and vulnerability discovery. Use for market research, competitor monitoring, pricing strategy, and specification benchmarking.
---

# Amazon Competitor Analyzer

This skill scrapes Amazon product data from user-provided ASINs using browseract.com's browser automation API and performs deep competitive analysis.

## When to Use This Skill

- Competitive research: Input multiple ASINs to understand market landscape
- Pricing strategy analysis: Compare price bands across similar products
- Specification benchmarking: Deep dive into technical specs and feature differences
- Review insights: Analyze review quality, quantity, and sentiment patterns
- Market opportunity discovery: Identify gaps and potential threats

## What This Skill Does

- ASIN Data Collection: Extract product title, price, rating, review count, images
- Specification Extraction: Deep extraction of technical specs, features, and materials
- Review Quality Analysis: Analyze review patterns, keywords, and sentiment
- Multi-Dimensional Comparison: Side-by-side comparison of key metrics
- Moat Identification: Identify core competitive advantages and barriers
- Vulnerability Discovery: Find competitor weaknesses and market opportunities

## Prerequisites

### BrowserAct.com Account Setup

You need a BrowserAct.com account and API key:
- Visit [browseract.com](https://browseract.com) to sign up
- Navigate to [API Settings](https://www.browseract.com/reception/integrations) to generate an API key
- Set environment variable: `export BROWSERACT_API_KEY="your-api-key-here"`

## Usage

### Single Product Analysis
```
python scripts/amazon_competitor_analyzer.py B09G9GB4MG
```

### Multiple Products
```
python scripts/amazon_competitor_analyzer.py B09G9GB4MG B07ABC11111 B08N5WRWNW
```

### With Output Directory
```
python scripts/amazon_competitor_analyzer.py B09G9GB4MG -o ./output
```

### Output Formats
- CSV: Structured data table
- Markdown: Comprehensive report
- JSON: Raw data with analysis

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| asins | string | - | One or more Amazon ASINs to analyze |
| --output, -o | string | ./output | Output directory |
| --format | string | all | Output format (csv/markdown/json/all) |
| --api-key | string | env | BrowserAct API key |

## Error Handling

- **Invalid API Key**: Check BROWSERACT_API_KEY environment variable
- **Network Error**: Verify internet connection
- **Rate Limit**: Wait and retry with exponential backoff
- **Invalid ASIN**: Verify ASIN format (10 alphanumeric characters)

## Script Reference

The python script `scripts/amazon_competitor_analyzer.py` handles all data collection via BrowserAct's browser automation API. Run `python scripts/amazon_competitor_analyzer.py --help` for full usage.
