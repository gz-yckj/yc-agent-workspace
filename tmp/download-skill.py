import urllib.request, json, os

# Get version with files detail
d = json.loads(urllib.request.urlopen('https://clawhub.ai/api/v1/skills/web-search/versions/1.0.0', timeout=15).read().decode())
files = d.get('version', {}).get('files', [])
for f in files:
    fp = f['path']
    print(f'File: {fp}')
    print(f'Size: {f["size"]}')
    print(f'SHA256: {f["sha256"][:20]}...')
    print()

skill_dir = r'C:\Users\Administrator\.openclaw\workspace\main\skills\web-search'
os.makedirs(skill_dir, exist_ok=True)

for f in files:
    fpath = f['path']
    sha = f['sha256']
    url = f'https://clawhub.ai/api/v1/skills/web-search/versions/1.0.0/files/{sha}'
    print(f'Trying: {url}')
    try:
        data = urllib.request.urlopen(url, timeout=30).read()
        print(f'  SUCCESS: {len(data)} bytes')
        dest = os.path.join(skill_dir, fpath)
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        with open(dest, 'wb') as fh:
            fh.write(data)
        print(f'  Saved: {dest}')
    except Exception as e:
        print(f'  FAILED: {e}')
