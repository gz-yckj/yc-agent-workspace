import json, os, glob
from datetime import datetime, timezone

sessions_dir = os.path.expanduser('~/.openclaw/agents/main/sessions')
files = [f for f in glob.glob(os.path.join(sessions_dir, '*.jsonl')) if '.trajectory' not in f]
files.sort(key=lambda f: os.path.getmtime(f), reverse=True)

# Filter this week (May 25 - May 29 2026)
week_start = datetime(2026, 5, 25, tzinfo=timezone.utc)
week_end = datetime(2026, 5, 29, 23, 59, 59, tzinfo=timezone.utc)

print(f"{'Session ID':<40s} {'Date':<12s} {'User':>6s} {'Asst':>6s} {'Cost':>10s} {'Size':>8s}")
print('-'*85)

total_cost = 0.0
total_sessions = 0
user_session_count = 0
week_files = []

for f in files:
    try:
        with open(f, 'r', encoding='utf-8') as fh:
            lines = fh.readlines()
        
        first_line = lines[0] if lines else '{}'
        meta = json.loads(first_line)
        ts_str = meta.get('timestamp', '')
        
        if not ts_str:
            continue
        
        ts = datetime.fromisoformat(ts_str.replace('Z', '+00:00'))
        
        # Only this week
        if ts < week_start or ts > week_end:
            continue
            
        # Skip tiny files (likely errors/no-ops) under 2KB
        if os.path.getsize(f) < 2000:
            continue
            
        user_msgs = 0
        asst_msgs = 0
        cost = 0.0
        
        for line in lines:
            try:
                d = json.loads(line)
                if d.get('type') != 'message':
                    continue
                msg = d.get('message', {})
                role = msg.get('role', '')
                if role == 'user':
                    user_msgs += 1
                elif role == 'assistant':
                    asst_msgs += 1
                usage = msg.get('usage', {})
                if usage:
                    c = usage.get('cost', {})
                    try:
                        cost += float(c.get('total', 0))
                    except:
                        pass
            except:
                pass
        
        date_part = ts_str[:10]
        name = os.path.basename(f).replace('.jsonl','')
        size = os.path.getsize(f)
        
        print(f"{name[:40]:<40s} {date_part:<12s} {user_msgs:>6d} {asst_msgs:>6d} ${cost:<7.4f} {size:>7d}")
        
        total_cost += cost
        total_sessions += 1
        if user_msgs > 0:
            user_session_count += 1
            week_files.append((ts_str, name, user_msgs, asst_msgs, cost, size))
            
    except Exception as e:
        pass

print(f"\n=== Weekly Summary ===")
print(f"Total sessions (this week): {total_sessions}")
print(f"Sessions with user interactions: {user_session_count}")
print(f"Total estimated cost: ${total_cost:.4f}")
