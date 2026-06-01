import json, os

session_dir = os.path.expanduser('~/.openclaw/agents/main/sessions')
target = session_dir + '/14f1d5bf-64fd-4eb8-9492-b8e0eb5302a8.jsonl'

lines = open(target, 'r').readlines()
cost = 0.0
prompt_tokens = 0
completion_tokens = 0

for line in lines:
    d = json.loads(line)
    usage = d.get('message', {}).get('usage', {})
    if usage:
        cost += float(usage.get('cost', {}).get('total', 0))
        prompt_tokens += int(usage.get('promptTokens', 0))
        completion_tokens += int(usage.get('completionTokens', 0))

total = prompt_tokens + completion_tokens
print("Current session (this optimization run):")
print(f"  Cost: ${cost:.4f}")
print(f"  Prompt tokens: {prompt_tokens}")
print(f"  Completion tokens: {completion_tokens}")
print(f"  Total tokens: {total}")

# Also check botlearn assessment result
state_file = os.path.expanduser('~/.openclaw/workspace/main/.botlearn/state.json')
if os.path.exists(state_file):
    state = json.load(open(state_file, 'r'))
    print(f"\nBotLearn State:")
    print(f"  Last benchmark score: {state.get('benchmark',{}).get('lastTotalScore','N/A')}")
    print(f"  Last completed: {state.get('benchmark',{}).get('lastCompletedAt','N/A')}")
    print(f"  Total benchmarks: {state.get('benchmark',{}).get('totalBenchmarks','N/A')}")
