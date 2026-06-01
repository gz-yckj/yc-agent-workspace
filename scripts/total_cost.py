import json, os, glob

session_dir = os.path.expanduser('~/.openclaw/agents/main/sessions')
files = [f for f in glob.glob(os.path.join(session_dir, '*.jsonl')) if '.trajectory' not in f]

total_cost = 0.0
for f in files:
    try:
        with open(f, 'r', encoding='utf-8') as fh:
            lines = fh.readlines()
        for line in lines:
            d = json.loads(line)
            usage = d.get('message', {}).get('usage', {})
            if usage:
                total_cost += float(usage.get('cost', {}).get('total', 0))
    except:
        pass

print(f'Total all-time cost: ${total_cost:.4f}')
print(f'Total all-time cost: ${round(total_cost, 4)}')
