# -*- coding: utf-8 -*-
"""Fetch a whole book from the hdith.com API (api/v1) into the app's AB-shaped JSON."""
import json, time, urllib.request, urllib.parse, re
UA = {'User-Agent': 'Mozilla/5.0'}
API = 'https://hdith.com/api/v1'

def _get(url, tries=4):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA)
            return json.loads(urllib.request.urlopen(req, timeout=60).read().decode('utf-8'))
        except Exception as e:
            if i == tries - 1: raise
            time.sleep(2 + 2 * i)

def _leaves(book_id):
    """Depth-first walk of the TOC, returning (chapter_id, title) for chapters that hold hadiths."""
    out = []
    stack = [f'{API}/books/{book_id}/toc']
    seen = set()
    while stack:
        url = stack.pop()
        d = _get(url)
        for c in d.get('data') or []:
            cid = c['id']
            if cid in seen: continue
            seen.add(cid)
            if c.get('hadith_count'):
                out.append((cid, c['title']))
            if c.get('has_subchapters'):
                stack.append(f'{API}/books/{book_id}/toc?parent_id={cid}')
            time.sleep(0.15)
    return out

def _hadiths(book_id, cid):
    rows, page = [], 1
    while True:
        d = _get(f'{API}/books/{book_id}/chapters/{cid}/hadiths?per_page=100&page={page}')
        data = d.get('data') or []
        rows += data
        meta = d.get('meta') or {}
        if not data or page >= (meta.get('last_page') or 1): break
        page += 1
        time.sleep(0.15)
    return rows

def fetch_book(book_id, slug):
    chapters = _leaves(book_id)
    chs, hs = [], []
    for i, (cid, title) in enumerate(chapters, 1):
        chs.append({'id': i, 'arabic': re.sub(r'\s+', ' ', title).strip()})
        for h in _hadiths(book_id, cid):
            txt = re.sub(r'\s+', ' ', h.get('text') or '').strip()
            txt = re.sub(r'^([0-9\u0660-\u0669]+\s*[-–]?\s*)+', '', txt).strip()
            if not txt: continue
            try: num = int(re.sub(r'[^0-9]', '', str(h.get('number') or '')) or 0)
            except ValueError: num = 0
            hs.append({'id': h['id'], 'idInBook': num or (len(hs) + 1), 'chapterId': i, 'arabic': txt})
        time.sleep(0.1)
    return {'chapters': chs, 'hadiths': hs}

if __name__ == '__main__':
    import sys
    b = fetch_book(int(sys.argv[1]), sys.argv[2])
    print(sys.argv[2], 'hadiths', len(b['hadiths']), 'chapters', len(b['chapters']))
    print('first:', b['hadiths'][0]['idInBook'], b['hadiths'][0]['arabic'][:100])
