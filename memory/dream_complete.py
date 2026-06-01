"""
Dream Cycle Completion Script
=============================
Promotes high-confidence light/REM candidates into MEMORY.md.
Run after REM sleep phase to complete the dream cycle.

Usage:
    python dream_complete.py            # Auto-promote candidates
    python dream_complete.py --dry-run  # Preview only
"""

import re, os, sys, json
from datetime import date

MEMORY_FILE = os.path.expanduser("~/.openclaw/workspace/main/MEMORY.md")
DREAM_DIR = os.path.expanduser("~/.openclaw/workspace/main/memory/dreaming")

def parse_light_sleep(light_file):
    """Parse light sleep file and extract high-confidence candidates."""
    if not os.path.isfile(light_file):
        return []
    
    with open(light_file, "r", encoding="utf-8", errors="replace") as f:
        text = f.read()
    
    candidates = []
    # Split by "- Candidate:" markers
    parts = text.split("- Candidate:")
    for part in parts[1:]:
        conf_match = re.search(r"confidence: ([\d.]+)", part)
        title_match = re.search(r"^([^\n]+)", part.strip())
        
        conf = float(conf_match.group(1)) if conf_match else 0
        title = title_match.group(1).strip()[:100] if title_match else "?"
        
        # Extract evidence
        evidence_match = re.findall(r"evidence: ([^\n]+)", part)
        evidence = [e.strip() for e in evidence_match]
        
        recalls_match = re.search(r"recalls: (\d+)", part)
        recalls = int(recalls_match.group(1)) if recalls_match else 0
        
        candidates.append({
            "confidence": conf,
            "title": title,
            "evidence": evidence,
            "recalls": recalls,
            "body": part.strip()
        })
    
    return candidates

def promote_candidates(light_file, dry_run=False):
    """Promote candidates with high enough confidence to MEMORY.md."""
    candidates = parse_light_sleep(light_file)
    
    today = date.today().isoformat()
    
    # Selection rules:
    # 1. confidence >= 0.62 AND recalls >= 1 → promote 
    # 2. confidence >= 0.70 → promote (even if 0 recalls)
    # 3. Anything that looks like a key decision/config change → promote
    promote_keywords = ["核心任务", "固定", "安装", "配置", "修复", "规则", 
                        "升级", "禁用", "重构", "创建", "工具脚本", "CLI"]
    
    to_promote = []
    for c in candidates:
        should = False
        reason = ""
        if c["confidence"] >= 0.70:
            should = True
            reason = f"high_confidence({c['confidence']})"
        elif c["confidence"] >= 0.62 and c["recalls"] >= 1:
            should = True
            reason = f"confidence({c['confidence']})+recalls({c['recalls']})"
        else:
            for kw in promote_keywords:
                if kw in c["title"] and c["confidence"] >= 0.60:
                    should = True
                    reason = f"keyword_match({kw})"
                    break
        
        if should:
            to_promote.append({**c, "promote_reason": reason})
    
    if dry_run:
        print(f"Found {len(candidates)} candidates total")
        print(f"Would promote {len(to_promote)}:")
        for c in to_promote:
            print(f"  [{c['confidence']}] ({c['promote_reason']}) {c['title'][:80]}")
        return
    
    if not to_promote:
        print(f"No candidates to promote from {light_file}")
        return
    
    # Build MEMORY.md section
    promote_section = f"""
## 🌙 Dream-cycle Promoted ({today})

"""
    for c in to_promote:
        promote_section += f"- **[{c['confidence']}]** {c['title']} — _{c['promote_reason']}_\n"
    
    promote_section += "\n"
    
    # Append to MEMORY.md
    if os.path.isfile(MEMORY_FILE):
        with open(MEMORY_FILE, "a", encoding="utf-8") as f:
            f.write(promote_section)
        print(f"Promoted {len(to_promote)} candidates to MEMORY.md")
    else:
        print(f"MEMORY.md not found at {MEMORY_FILE}")
    
    # Update deep sleep file to record the promotion
    deep_file = os.path.join(DREAM_DIR, "deep", f"{today}.md")
    os.makedirs(os.path.dirname(deep_file), exist_ok=True)
    with open(deep_file, "w", encoding="utf-8") as f:
        f.write(f"# Deep Sleep\n\n")
        f.write(f"- Ranked {len(candidates)} candidate(s) for durable promotion.\n")
        f.write(f"- Promoted {len(to_promote)} candidate(s) into MEMORY.md.\n")
        if to_promote:
            f.write(f"\n### Promoted Items\n")
            for c in to_promote:
                f.write(f"- [{c['confidence']}] {c['title'][:80]}\n")
    print(f"Updated {deep_file}")

if __name__ == "__main__":
    dry_run = "--dry-run" in sys.argv
    
    today = date.today().isoformat()
    light_file = os.path.join(DREAM_DIR, "light", f"{today}.md")
    
    if os.path.isfile(light_file):
        promote_candidates(light_file, dry_run)
    else:
        print(f"No light sleep file for {today}")
        # Try the most recent light file
        files = sorted(os.listdir(os.path.join(DREAM_DIR, "light")), reverse=True)
        if files:
            light_file = os.path.join(DREAM_DIR, "light", files[0])
            print(f"Using most recent: {light_file}")
            promote_candidates(light_file, dry_run)
        else:
            print("No light sleep files found")
