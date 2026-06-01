import json, os, glob
from datetime import datetime, timezone

sessions_dir = os.path.expanduser('~/.openclaw/agents/main/sessions')
files = [f for f in glob.glob(os.path.join(sessions_dir, '*.jsonl')) if '.trajectory' not in f]
files.sort(key=lambda f: os.path.getmtime(f), reverse=True)

week_start = datetime(2026, 5, 25, tzinfo=timezone.utc)
week_end = datetime(2026, 5, 29, 23, 59, 59, tzinfo=timezone.utc)

# Focus on major sessions (size > 80KB)
major_sessions = []

for f in files:
    size = os.path.getsize(f)
    if size < 80000:
        continue
    try:
        with open(f, 'r', encoding='utf-8') as fh:
            lines = fh.readlines()
        
        first_line = json.loads(lines[0])
        ts_str = first_line.get('timestamp', '')
        ts = datetime.fromisoformat(ts_str.replace('Z', '+00:00'))
        
        if ts < week_start or ts > week_end:
            continue
        
        user_messages = []
        for line in lines:
            try:
                d = json.loads(line)
                if d.get('type') != 'message' or d.get('message',{}).get('role') != 'user':
                    continue
                content = d.get('message',{}).get('content',[])
                text_parts = []
                if isinstance(content, list):
                    for c in content:
                        if isinstance(c, dict) and c.get('type') == 'text':
                            text_parts.append(c.get('text',''))
                if text_parts:
                    user_messages.append(' '.join(text_parts))
            except:
                pass
        
        name = os.path.basename(f).replace('.jsonl','')
        major_sessions.append((ts_str, name, user_messages, os.path.getsize(f)))
    except:
        pass

major_sessions.sort(key=lambda x: x[3], reverse=True)

print(f"Analyzing {len(major_sessions)} major sessions this week\n")

for ts, name, msgs, size in major_sessions[:20]:
    print(f"=== {name} ({ts[:10]}, {len(msgs)} user msgs, {size}B) ===")
    for i, msg in enumerate(msgs[:3]):
        short = msg[:200].replace('\n', ' ')
        print(f"  [{i+1}] {short}")
    if len(msgs) > 3:
        print(f"  ... and {len(msgs)-3} more messages")
    print()
