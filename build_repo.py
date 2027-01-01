# -*- coding: utf-8 -*-
# grades sidecar v13 (per-book hdith gradings, merged by idInBook)
import json, re, os, sys, glob

SRC = '/tmp'
# cross-book near-duplicate map (generated offline): canon {slug:num -> [[slug,num],...]}, hidden {slug:num -> canonKey}
DD_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dedupe.json')
try:
    DD = json.load(open(DD_PATH, encoding='utf-8'))
except Exception:
    DD = {'canon': {}, 'hidden': {}}
DD_CANON, DD_HIDDEN = DD.get('canon', {}), DD.get('hidden', {})

BASE = 'https://raw.githubusercontent.com/AhmedBaset/hadith-json/main/db/by_book/'
CORPUS = {k: BASE + 'the_9_books/' + k + '.json' for k in
          ['bukhari', 'muslim', 'abudawud', 'tirmidhi', 'nasai', 'ibnmajah', 'malik', 'darimi', 'ahmed']}
CORPUS.update({k: BASE + 'other_books/' + v + '.json' for k, v in {
    'riyad': 'riyad_assalihin', 'shamail': 'shamail_muhammadiyah', 'bulugh': 'bulugh_almaram',
    'adab': 'aladab_almufrad', 'mishkat': 'mishkat_almasabih'}.items()})
CORPUS.update({k: BASE + 'forties/' + v + '.json' for k, v in {
    'nawawi': 'nawawi40', 'qudsi': 'qudsi40'}.items()})
FA_ONLY = {}
HDITH = {}   # slug -> hdith.com book id (whole book fetched from their public API)
OLD_CAT = None
BOOKS = [
    ('bukhari',  'صحيح البخاري', 'الإمام محمد بن إسماعيل البخاري'),
    ('muslim',   'صحيح مسلم', 'الإمام مسلم بن الحجاج النيسابوري'),
    ('abudawud', 'سنن أبي داود', 'الإمام أبو داود السجستاني'),
    ('tirmidhi', 'جامع الترمذي', 'الإمام أبو عيسى الترمذي'),
    ('nasai',    'سنن النسائي', 'الإمام أحمد بن شعيب النسائي'),
    ('ibnmajah', 'سنن ابن ماجه', 'الإمام محمد بن يزيد ابن ماجه'),
    ('malik',    'موطأ مالك', 'الإمام مالك بن أنس'),
    ('darimi',   'سنن الدارمي', 'الإمام عبد الله بن عبد الرحمن الدارمي'),
    ('nawawi',   'الأربعون النووية', 'الإمام يحيى بن شرف النووي'),
    ('riyad',    'رياض الصالحين', 'الإمام يحيى بن شرف النووي'),
    ('bulugh',   'بلوغ المرام', 'الحافظ ابن حجر العسقلاني'),
    ('adab',     'الأدب المفرد', 'الإمام محمد بن إسماعيل البخاري'),
    ('shamail',  'الشمائل المحمدية', 'الإمام أبو عيسى الترمذي'),
    ('mishkat',  'مشكاة المصابيح', 'الإمام محمد بن عبد الله الخطيب التبريزي'),
    ('qudsi',    'الأربعون القدسية', 'أحاديث قدسية مجموعة'),
    ('ahmad',    'مسند أحمد', 'الإمام أحمد بن حنبل'),
    ('hibban',   'صحيح ابن حبان', 'الإمام ابن حبان البستي'),
    ('mustadrak','المستدرك على الصحيحين', 'الإمام الحاكم النيسابوري'),
    ('sahihjami','صحيح الجامع الصغير وزيادته', 'الإمام محمد ناصر الدين الألباني'),
    ('daifjami', 'ضعيف الجامع الصغير وزيادته', 'الإمام محمد ناصر الدين الألباني'),
    ('sahihnasai','صحيح سنن النسائي', 'الإمام محمد ناصر الدين الألباني'),
    ('sahihbukhari','مختصر صحيح البخاري', 'الإمام محمد ناصر الدين الألباني'),
    ('sahihahadith','صحيح الترغيب والترهيب', 'الإمام محمد ناصر الدين الألباني'),
    ('daifahadith','ضعيف الترغيب والترهيب', 'الإمام محمد ناصر الدين الألباني'),
    ('sahihmawd','صحيح موارد الظمآن', 'الإمام محمد ناصر الدين الألباني'),
    ('daiftirmidhi','ضعيف سنن الترمذي', 'الإمام محمد ناصر الدين الألباني'),
    ('daifabudawud','ضعيف سنن أبي داود', 'الإمام محمد ناصر الدين الألباني'),
    ('daifnasai','ضعيف سنن النسائي', 'الإمام محمد ناصر الدين الألباني'),
    ('daifmawd','ضعيف موارد الظمآن', 'الإمام محمد ناصر الدين الألباني'),
    ('sahihab','صحيح الأدب المفرد', 'الإمام محمد ناصر الدين الألباني'),
    ('daifadab','ضعيف الأدب المفرد', 'الإمام محمد ناصر الدين الألباني'),
    ('hibban_ta','التعليقات الحسان على صحيح ابن حبان', 'الإمام محمد ناصر الدين الألباني'),
    ('ibnkhuzayma','صحيح ابن خزيمة', 'الإمام محمد بن إسحاق بن خزيمة'),
    ('darqutni','سنن الدارقطني', 'الإمام علي بن عمر الدارقطني'),
    ('tabarani_kabir','المعجم الكبير للطبراني', 'الإمام سليمان بن أحمد الطبراني'),
    ('tabarani_awsat','المعجم الأوسط للطبراني', 'الإمام سليمان بن أحمد الطبراني'),
    ('ibnabishayba','مصنف ابن أبي شيبة', 'الإمام أبو بكر بن أبي شيبة'),
]
HDITH_GRADES = {'sahihjami', 'daifjami', 'hibban', 'sahihahadith'}
HDITH = {'ahmad': 8, 'hibban': 10, 'mustadrak': 24, 'sahihjami': 2449, 'daifjami': 2109,
         'sahihnasai': 2064, 'sahihbukhari': 3257, 'sahihahadith': 2016, 'daifahadith': 2017, 'sahihmawd': 2689, 'daiftirmidhi': 2070, 'daifabudawud': 2184, 'daifnasai': 2065, 'daifmawd': 2697, 'sahihab': 2079, 'daifadab': 2081, 'hibban_ta': 2042, 'ibnkhuzayma': 11, 'darqutni': 18, 'tabarani_kabir': 12, 'tabarani_awsat': 13, 'ibnabishayba': 15}

# --- كتب مضافة من موقع مدارات الحديث (app.abuabdullah.online) — بياناتها في extra-books.json ---
EXTRA_BOOKS = [
    ('fawaid', 'الفوائد المجموعة', 'الإمام محمد بن علي الشوكاني'),
    ('mawduat_ibnjawzi', 'الموضوعات لابن الجوزي', 'الإمام أبو الفرج ابن الجوزي'),
    ('mawduat_saghani', 'الموضوعات للصغاني', 'الإمام الحسن بن محمد الصغاني'),
    ('ilal_mutanahiya', 'العلل المتناهية', 'الإمام أبو الفرج ابن الجوزي'),
    ('maqasid_hasana', 'المقاصد الحسنة', 'الحافظ شمس الدين السخاوي'),
    ('durrar_muntathira', 'الدرر المنتثرة', 'الحافظ جلال الدين السيوطي'),
    ('kashf_khafa', 'كشف الخفاء', 'الإمام إسماعيل العجلوني'),
    ('asna_matalib', 'أسنى المطالب', 'الشيخ محمد بن درويش الحوت البيروتي'),
]
EXTRA_SLUGS = {x[0] for x in EXTRA_BOOKS}
_EXTRA_CACHE = {}
def extra_data():
    if not _EXTRA_CACHE:
        p = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'extra-books.json')
        if os.path.exists(p):
            _EXTRA_CACHE.update(json.load(open(p, encoding='utf-8')))
    return _EXTRA_CACHE
for _s, _t, _a in EXTRA_BOOKS:
    if _s not in [x[0] for x in BOOKS]:
        BOOKS.append((_s, _t, _a))
    HDITH.setdefault(_s, 0)
DIAC = set(range(0x064B, 0x0660)) | {0x0670, 0x0653, 0x0654, 0x0655, 0x0640}
for r in [(0x06D6, 0x06ED), (0x08D3, 0x08FF)]:
    DIAC |= set(range(r[0], r[1] + 1))
NORM = {'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ى': 'ي', 'ة': 'ه', 'ؤ': 'و', 'ئ': 'ي'}

def strip_map(s):
    out = []; idx = []
    for i, ch in enumerate(s):
        if ord(ch) in DIAC: continue
        out.append(NORM.get(ch, ch)); idx.append(i)
    return ''.join(out), idx

def disp_of(s):
    return re.sub(r'\s+', ' ', ''.join(ch for ch in s if ord(ch) not in DIAC)).strip()

def key_of(s):
    t = ''.join(NORM.get(ch, ch) for ch in s if ord(ch) not in DIAC)
    t = re.sub(r'[\u061F\u060C\u061B:؛.,،\-–—()\[\]{}"«»\u201c\u201d]', ' ', t)
    return re.sub(r'\s+', ' ', t).strip()

CONNECT = ['وحدثنا','وحدثني','حدثناهم','حدثناه','حدثنيه','حدثنا','حدثني','حدثنه',
           'وأخبرنا','أخبرناه','أخبرني','أخبرنا','أنبأنا','أنبأني','يحدثنا','يحدثني','يحدث',
           'سمعنا','سمعت','سمع','قالت','قالوا','تقول','يقول','قال','عن','أنه','أنها','أن','ح']
CONNECT_S = sorted({key_of(c) for c in CONNECT}, key=len, reverse=True)
L = '\u0621-\u064A'
CONN_RE = re.compile(r'(?<![' + L + r'])(' + '|'.join(CONNECT_S) + r')(?![' + L + r'])')
PROPHET = re.compile(r'(?<![' + L + r'])(رسول الله|النبي|النبي صلي الله عليه وسلم)(?![' + L + r'])')
TAIL = ['على المنبر','علي المنبر','وهو','يقول','تقول','يحدث','وهي','عند','حتى','حتي','اذا','فاذا','يسمع','سمعت']
CUT_PREP = [' على ',' علي ',' في ',' عند ',' حتى ',' الي ',' مع ',' يوم ',' بين ']
GENERIC = {'ابي','ابيه','جده','جدته','امه','عمه','عمته','خاله','مولاه','مولي','اخيه','اخته'}

def clean_name(raw):
    d = disp_of(raw)
    for h in ['رضي الله عنهما','رضي الله عنهم','رضي الله عنها','رضي الله عنه','رضى الله عنه',
              'رحمه الله','رحمها الله','صلى الله عليه وسلم','صلي الله عليه وسلم','عليه السلام','عليها السلام','تعالى','تعالي']:
        d = d.replace(h, ' ')
    d = re.sub(r'\s+', ' ', d).strip(' .،؛:()"\'«»-و')
    for w in TAIL:
        i = d.find(' ' + w)
        if i > 2: d = d[:i].strip()
    for p in CUT_PREP:
        i = d.find(p)
        if i > 2 and len(d) - i < 30: d = d[:i].strip()
    return re.sub(r'\s+', ' ', d).strip(' .،؛:()"\'«»-و ')

def parse_isnad(text):
    s, idx = strip_map(text)
    m = PROPHET.search(s)
    if not m: return [], text.strip()
    cut = 0
    for cm in CONN_RE.finditer(s, 0, m.start()): cut = cm.start()
    if cut == 0: cut = m.start()
    isnad_s = s[:cut]
    spans = []; last = 0
    for cm in CONN_RE.finditer(isnad_s):
        spans.append((last, cm.start())); last = cm.end()
    spans.append((last, len(isnad_s)))
    names = []
    for a, b in spans:
        if b - a < 4: continue
        nm = clean_name(text[idx[a]:idx[b - 1] + 1])
        if not nm or len(nm) > 42 or len(nm.split()) > 7: continue
        if re.match(r'^(رسول|النبي|الله|حديث|باب|كتاب)', key_of(nm)): continue
        if re.search(r'[{}﴿﴾]', nm) or re.match(r'^(قال|قالت|قلت|يقول|تقول|قالوا)(\s|$)', key_of(nm)): continue
        names.append(nm)
    out = []
    for n in names:
        if not out or out[-1] != n: out.append(n)
    return out, text[idx[cut]:].strip()

# ---------------- grades (الحكم) from the sunnah.com grading set ----------------
FA = 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/'
SCHOLAR = {
 'Al-Albani': 'الألباني',
 'Muhammad Muhyi Al-Din Abdul Hamid': 'محمد محيي الدين عبد الحميد',
 'Shuaib Al Arnaut': 'شعيب الأرنؤوط',
 'Zubair Ali Zai': 'زبير علي زاي',
 'Ahmad Muhammad Shakir': 'أحمد محمد شاكر',
 'Bashar Awad Maarouf': 'بشار عواد معروف',
 'Abu Ghuddah': 'عبد الفتاح أبو غدة',
 'Muhammad Fouad Abd al-Baqi': 'محمد فؤاد عبد الباقي',
 'Muhammad Fouad Abd al-Baqi': 'محمد فؤاد عبد الباقي',
 'Salim Al-Hilali': 'سليم الهلالي',
 'Darussalam': 'دار السلام',
 'Hasan': 'حسن',
}
GRADE_RULES = [
 (r'Sahih\s+Bukhari.*Sahih\s+Muslim|Sahih\s+Muslim.*Sahih\s+Bukhari|Agreed\s+Upon', 'صحيح — متفق عليه', 'sahih'),
 (r'Sahih\s+Bukhari', 'صحيح — رواه البخاري', 'sahih'),
 (r'Sahih\s+Muslim', 'صحيح — رواه مسلم', 'sahih'),
 (r'Very\s+Daif\s+Isnaad', 'إسناده ضعيف جدًا', 'daif'),
 (r'Very\s+Daif', 'ضعيف جدًا', 'daif'),
 (r'Sahih\s+Lighairihi', 'صحيح لغيره', 'sahih'),
 (r'Hasan\s+Lighairihi', 'حسن لغيره', 'hasan'),
 (r'Sahih\s+Isnaad\s+Mursal|Isnaad\s+Sahih\s+Mursal', 'إسناده صحيح مرسل', 'sahih'),
 (r'Sahih\s+Isnaad\s+Mauquf|Sahih\s+Isnaad\s+Muquf', 'إسناده صحيح موقوف', 'sahih'),
 (r'Sahih\s+Isnaad\s+Maqtu', 'إسناده صحيح مقطوع', 'sahih'),
 (r'Sahih\s+Muquf|Sahih\s+Mauquf', 'صحيح موقوف', 'sahih'),
 (r'Sahih\s+Maqtu', 'صحيح مقطوع', 'sahih'),
 (r'Sahih\s+Matn', 'صحيح المتن', 'sahih'),
 (r'Sahih\s+Mutawatir', 'صحيح متواتر', 'sahih'),
 (r'Sahih\s+Hadith', 'حديث صحيح', 'sahih'),
 (r'Isnaad\s+Sahih|Sahih\s+Isnaad', 'إسناده صحيح', 'sahih'),
 (r'Isnaad\s+Hasan|Hasan\s+Isnaad', 'إسناده حسن', 'hasan'),
 (r'Daif\s+Isnaad|Isnaad\s+Daif|Sanad\s+Daif', 'إسناده ضعيف', 'daif'),
 (r'Hasan\s+Sahih', 'حسن صحيح', 'hasan'),
 (r'Sahih', 'صحيح', 'sahih'),
 (r'Hasan', 'حسن', 'hasan'),
 (r'Daif', 'ضعيف', 'daif'),
 (r'Mawdu', 'موضوع', 'mawdu'),
 (r'Batil', 'باطل', 'mawdu'),
 (r'Shadh', 'شاذ', 'daif'),
 (r'Munkar', 'منكر', 'daif'),
 (r'Maqtu', 'مقطوع', 'other'),
]
def grade_ar(g):
    s = re.sub(r'\([0-9]+\)', ' ', g or '')
    s = re.sub(r'\s+', ' ', s).strip()
    if not s or s == '-': return None
    for pat, ar, cls in GRADE_RULES:
        if re.search(pat, s, re.I):
            return [ar, cls]
    return [s, 'other']

CM_RE = re.compile(r'هذا حديث ([^.،]{0,45})')
CM_MAP = [('موضوع', 'موضوع', 'mawdu'), ('منكر', 'منكر', 'daif'), ('ضعيف', 'ضعيف', 'daif'),
          ('حسن', 'حسن', 'hasan'), ('صحيح', 'صحيح', 'sahih')]
def compiler_grade(txt):
    m = CM_RE.search(re.sub(r'[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]', '', txt))
    if not m: return None
    seg = m.group(1)
    has_h = 'حسن' in seg
    has_s = 'صحيح' in seg
    if 'موضوع' in seg: return ['موضوع', 'mawdu']
    if 'منكر' in seg: return ['منكر', 'daif']
    if 'ضعيف' in seg: return ['ضعيف', 'daif']
    if has_h and has_s: return ['حسن صحيح', 'hasan']
    if has_h: return ['حسن', 'hasan']
    if has_s: return ['صحيح', 'sahih']
    return None

PAREN_RE = re.compile(r'\(([^()]{1,24})\)')
PAREN_MAP = [('موضوع', 'موضوع', 'mawdu'), ('ضعيف جدا', 'ضعيف جدًا', 'daif'),
             ('ضعيف', 'ضعيف', 'daif'), ('حسن صحيح', 'حسن صحيح', 'hasan'),
             ('صحيح لغيره', 'صحيح لغيره', 'sahih'), ('حسن لغيره', 'حسن لغيره', 'hasan'),
             ('حسن', 'حسن', 'hasan'), ('صحيح', 'صحيح', 'sahih')]
TEXT_GRADE_BOOKS = {'sahihjami', 'daifjami', 'sahihnasai', 'sahihbukhari', 'sahihahadith',
                    'daifahadith', 'sahihmawd', 'daiftirmidhi', 'daifabudawud', 'daifnasai',
                    'daifmawd', 'sahihab', 'daifadab'}
def paren_grade(txt):
    """The compiler's own ruling written inside the text, e.g. (صحيح) / (ضعيف)."""
    t = re.sub(r'[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]', '', txt)
    t = re.sub(r'\u0640', '', t).replace('جدا', 'جدا')
    for m in PAREN_RE.finditer(t):
        s = re.sub(r'\s+', ' ', m.group(1)).strip()
        for k, ar, cls in PAREN_MAP:
            if s == k: return [ar, cls]
    return None

def fuzzy_grade(key, pre):
    if not key: return None
    cands = pre.get(key[:80]) or []
    import difflib
    for ck, num in cands:
        if ck.startswith(key) or key.startswith(ck):
            r = min(len(ck), len(key)) / max(len(ck), len(key))
            if r >= 0.75: return num
        if difflib.SequenceMatcher(None, key, ck).quick_ratio() > 0.97:
            if difflib.SequenceMatcher(None, key, ck).ratio() >= 0.93: return num
    return None

def load_grades(slugs):
    import urllib.request
    out = {}
    for slug in slugs:
        fa_p = f'{SRC}/fa_{slug}.json'; en_p = f'{SRC}/faeng_{slug}.json'
        ok = True
        for url, p in ((FA + 'ara-' + slug + '.json', fa_p), (FA + 'eng-' + slug + '.json', en_p)):
            if not (os.path.exists(p) and os.path.getsize(p) > 100000):
                print('download grades', os.path.basename(p), flush=True)
                try:
                    urllib.request.urlretrieve(url, p)
                except Exception:
                    ok = False
                    break
        if not ok:
            out[slug] = {}; out['_pre_' + slug] = {}; out['_gn_' + slug] = {}
            print(f'{slug}: no grading set in source', flush=True)
            continue
        fa = json.load(open(fa_p, encoding='utf-8'))['hadiths']
        en = json.load(open(en_p, encoding='utf-8'))['hadiths']
        gnum = {}
        for h in en:
            gl = h.get('grades') or []
            rows = []
            for g in gl:
                t = grade_ar(g.get('grade', ''))
                if not t: continue
                rows.append([SCHOLAR.get(g.get('name', ''), g.get('name', '')), t[0], t[1]])
            if rows: gnum[h['hadithnumber']] = rows
        tmap = {}
        pre = {}
        for h in fa:
            k = re.sub(r'\s+', '', h.get('text', '') or '')
            if k and h['hadithnumber'] in gnum:
                tmap.setdefault(k, gnum[h['hadithnumber']])
                pre.setdefault(k[:80], []).append((k, h['hadithnumber']))
        out[slug] = tmap
        out['_pre_' + slug] = pre
        out['_gn_' + slug] = gnum
        print(f'{slug}: {len(gnum)} graded numbers, {len(tmap)} distinct graded texts', flush=True)
    return out

def fetch(outdir='.'):
    import urllib.request
    for slug, _, _ in BOOKS:
        p = f'{SRC}/ab_{slug}.json'
        if os.path.exists(p) and os.path.getsize(p) > 100000:
            continue
        if slug in EXTRA_SLUGS:
            xd = extra_data().get(slug)
            if xd:
                json.dump(xd, open(p, 'w', encoding='utf-8'), ensure_ascii=False)
                print('extra book', slug, len(xd['hadiths']), 'hadiths', flush=True)
                continue
        if slug in HDITH and os.path.exists(f'{outdir}/{slug}-1.json'):
            print('have chunks already, not fetching', slug, flush=True)
            continue
        here0 = os.path.dirname(os.path.abspath(__file__))
        parts = sorted(glob.glob(os.path.join(here0, 'pack', slug + '-*.txt'))) + \
                sorted(glob.glob(os.path.join(here0, slug + '-*.txt')))
        if slug in HDITH and parts:
            import base64 as _b64, gzip as _gz
            blob = ''.join(open(f, encoding='utf-8').read() for f in parts)
            data = json.loads(_gz.decompress(_b64.b64decode(blob)).decode('utf-8'))
            json.dump(data, open(p, 'w', encoding='utf-8'), ensure_ascii=False)
            print('unpacked', slug, len(data['hadiths']), 'hadiths from pack', flush=True)
            continue
        print('download', slug, flush=True)
        if slug in HDITH:
            here = os.path.dirname(os.path.abspath(__file__))
            meta = os.path.join(here, 'srcparts', slug + '-meta.json')
            if os.path.exists(meta):
                chs = json.load(open(meta, encoding='utf-8'))['chapters']
                hs = []
                for f in sorted(glob.glob(os.path.join(here, 'srcparts', slug + '-p*.json')),
                                key=lambda x: int(re.search(r'-p(\d+)\.json$', x).group(1))):
                    hs += json.load(open(f, encoding='utf-8'))
                json.dump({'chapters': chs, 'hadiths': hs}, open(p, 'w', encoding='utf-8'), ensure_ascii=False)
                print('assembled', slug, len(hs), 'hadiths from srcparts', flush=True)
            else:
                import hdith_fetch
                try:
                    book = hdith_fetch.fetch_book(HDITH[slug], slug, with_gradings=(slug in HDITH_GRADES))
                except Exception as e:
                    print('SKIP', slug, 'hdith fetch failed:', repr(e), flush=True)
                    book = None
                if book and book.get('hadiths'):
                    json.dump(book, open(p, 'w', encoding='utf-8'), ensure_ascii=False)
                else:
                    json.dump({'chapters': [], 'hadiths': []}, open(p, 'w', encoding='utf-8'), ensure_ascii=False)
        elif slug in CORPUS:
            urllib.request.urlretrieve(CORPUS[slug], p)
        else:
            # FA edition -> same shape (used for books the other corpus lacks)
            fa = FA + 'ara-' + FA_ONLY[slug] + '.json'
            raw = json.loads(urllib.request.urlopen(fa).read().decode('utf-8'))
            hs = [{'id': h['hadithnumber'], 'idInBook': h['hadithnumber'], 'chapterId': 1,
                   'arabic': h.get('text', '')} for h in raw['hadiths']]
            hs = [h for h in hs if h['arabic'].strip()]
            json.dump({'chapters': [{'id': 1, 'arabic': 'الأربعون النووية'}], 'hadiths': hs},
                      open(p, 'w', encoding='utf-8'), ensure_ascii=False)


def main(outdir):
    os.makedirs(outdir, exist_ok=True)
    global OLD_CAT
    OLD_CAT = None
    if os.path.exists(f'{outdir}/catalog.json'):
        try: OLD_CAT = json.load(open(f'{outdir}/catalog.json', encoding='utf-8'))
        except Exception: OLD_CAT = None
    fetch(outdir)
    books_meta = []; narr = {}; links = {}; disp = {}
    nref = {}; comp = {}
    total = 0
    G = load_grades([b[0] for b in BOOKS])
    PRE = {sl: G.get('_pre_' + sl, {}) for sl, _, _ in BOOKS}
    GN = {sl: G.get('_gn_' + sl, {}) for sl, _, _ in BOOKS}
    def gnum_of(sl, num):
        return GN.get(sl, {}).get(num)
    for bi, (slug, title, author) in enumerate(BOOKS):
        reused = False
        if slug in HDITH and os.path.exists(f'{outdir}/{slug}-1.json') and OLD_CAT:
            ob = [x for x in OLD_CAT.get('books', []) if x['slug'] == slug]
            if ob:
                ob = ob[0]
                ns2 = []; cs2 = []; ts2 = []; gs2 = []
                k = 1
                while os.path.exists(f'{outdir}/{slug}-{k}.json'):
                    cd = json.load(open(f'{outdir}/{slug}-{k}.json', encoding='utf-8'))
                    ns2 += cd['n']; cs2 += cd['c']; ts2 += cd['t']
                    gs2 += cd.get('g') or [None] * len(cd['n'])
                    k += 1
                d = {'chapters': [{'id': c['id'], 'arabic': c.get('arabic') or c.get('name') or 'باب'}
                                  for c in ob.get('chapters', [])],
                     'hadiths': [{'id': 0, 'idInBook': ns2[i], 'chapterId': cs2[i], 'arabic': ts2[i],
                                  'grades': gs2[i]} for i in range(len(ns2))]}
                reused = True
                print('reusing built chunks for', slug, len(ns2), flush=True)
        if not reused:
            d = json.load(open(f'{SRC}/ab_{slug}.json', encoding='utf-8'))
        if not d.get('hadiths'):
            print('empty book, skipping', slug, flush=True)
            continue
        gside = {}
        _h0 = os.path.dirname(os.path.abspath(__file__))
        _gp = sorted(glob.glob(os.path.join(_h0, 'pack', 'grades-' + slug + '-*.txt'))) + \
              sorted(glob.glob(os.path.join(_h0, 'grades-' + slug + '-*.txt')))
        if _gp:
            import base64 as _b64g, gzip as _gzg
            gside = json.loads(_gzg.decompress(_b64g.b64decode(
                ''.join(open(f, encoding='utf-8').read() for f in _gp))).decode('utf-8'))
            print('grades sidecar', slug, len(gside), flush=True)
        if gside:
            _n = 0
            for _h in d['hadiths']:
                if not _h.get('grades'):
                    _g = gside.get(str(_h.get('idInBook')))
                    if _g: _h['grades'] = _g; _n += 1
            print('grades merged', slug, _n, flush=True)
        chapters = {c['id']: re.sub(r'^كتاب\s*', '', c['arabic']).strip() for c in d['chapters']}
        # DEDUPE: drop exact copy-paste duplicates inside a book, keep differing variants
        _seen = set(); _hs = []; _dup = 0
        for _h in d['hadiths']:
            _t = re.sub(r'[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u08d3-\u08ff]', '', (_h.get('arabic') or ''))
            _k = re.sub(r'\s+', ' ', _t).strip()
            if not _k:
                _hs.append(_h); continue
            if _k in _seen:
                _dup += 1; continue
            _seen.add(_k); _hs.append(_h)
        if _dup:
            print(f'{slug}: dropped {_dup} copy-paste duplicates', flush=True)
            d = dict(d); d['hadiths'] = _hs
        hs = d['hadiths']
        ns = []; cs = []; ts = []; ix = []; gs = []
        gmap = G.get(slug, {})
        graded = 0
        for h in hs:
            txt = re.sub(r'\s+', ' ', h['arabic']).strip()
            chain, matn = ([], txt) if slug in EXTRA_SLUGS else parse_isnad(txt)
            ns.append(h['idInBook']); cs.append(h['chapterId']); ts.append(txt)
            key = re.sub(r'\s+', '', txt)
            rows = gmap.get(key) or h.get('grades') or gside.get(str(h.get('id')))
            if not rows:
                num = fuzzy_grade(key, PRE.get(slug, {}))
                if num: rows = gnum_of(slug, num)
            rows = list(rows) if rows else []
            cg = compiler_grade(txt)
            if cg: rows.append(['المصنف في نصه', cg[0], cg[1], 'c'])
            elif slug in TEXT_GRADE_BOOKS:
                pg = paren_grade(txt)
                if pg: rows.append(['المصنف في نصه', pg[0], pg[1], 'c'])
            if rows: graded += 1
            gs.append(rows or None)
            ix.append(key_of(matn)[:200])
            for j, nm in enumerate(chain):
                k = key_of(nm)
                if k in GENERIC or len(k) < 3: continue
                narr[k] = narr.get(k, 0) + 1
                nref.setdefault(k, []).append([bi, len(ns) - 1])
                if j == len(chain) - 1: comp[k] = comp.get(k, 0) + 1
                disp.setdefault(k, nm)
                Lk = links.setdefault(k, {'up': {}, 'down': {}})
                if j + 1 < len(chain):
                    nk = key_of(chain[j + 1]); Lk['up'][nk] = Lk['up'].get(nk, 0) + 1
                if j > 0:
                    nk = key_of(chain[j - 1]); Lk['down'][nk] = Lk['down'].get(nk, 0) + 1
        xs = []
        for _num in ns:
            _k = f'{slug}:{_num}'
            if _k in DD_HIDDEN:
                xs.append(DD_HIDDEN[_k])
            elif _k in DD_CANON:
                xs.append(DD_CANON[_k])
            else:
                xs.append(None)
        _hid = sum(1 for _x in xs if isinstance(_x, str))
        json.dump({'slug': slug, 'n': ns, 'c': cs, 't': ts, 'g': gs, 'x': xs},
                  open(f'{outdir}/{slug}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        json.dump({'slug': slug, 'n': ns, 'c': cs, 's': ix, 'h': [1 if _x and isinstance(_x, str) else 0 for _x in xs]},
                  open(f'{outdir}/{slug}-ix.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        cc = {}
        for c in cs: cc[c] = cc.get(c, 0) + 1
        chs = [{'id': cid, 'name': chapters.get(cid, 'باب'), 'n': cc[cid]} for cid in sorted(cc) if cc[cid]]
        st = {'sahih': 0, 'hasan': 0, 'daif': 0, 'mawdu': 0, 'mixed': 0, 'none': 0}
        for rows in gs:
            if not rows:
                st['none'] += 1; continue
            cs = set(r[2] for r in rows)
            if 'mawdu' in cs: st['mawdu'] += 1
            elif 'daif' in cs and (('sahih' in cs) or ('hasan' in cs)): st['mixed'] += 1
            elif 'daif' in cs: st['daif'] += 1
            elif 'sahih' in cs: st['sahih'] += 1
            elif 'hasan' in cs: st['hasan'] += 1
            else: st['none'] += 1
        books_meta.append({'slug': slug, 'title': title, 'author': author, 'total': len(hs),
                           'hidden': _hid, 'graded': graded, 'stats': st, 'chapters': chs})
        print(f'{slug}: graded {graded}/{len(hs)} {st}', flush=True)
        total += len(hs)
        print(f'{slug}: {len(hs)} hadiths, {len(chs)} chapters', flush=True)
    narrs = []
    for k, cnt in sorted(narr.items(), key=lambda kv: (-kv[1], kv[0])):
        Lk = links.get(k, {'up': {}, 'down': {}})
        narrs.append({'key': k, 'name': disp.get(k, k), 'count': cnt, 'comp': comp.get(k, 0),
                      'up': [[disp.get(u, u), c] for u, c in sorted(Lk['up'].items(), key=lambda kv: -kv[1])[:6]],
                      'down': [[disp.get(u, u), c] for u, c in sorted(Lk['down'].items(), key=lambda kv: -kv[1])[:6]]})
    for i, n in enumerate(narrs):
        n['num'] = i + 1
    _hidden_total = sum(b.get('hidden', 0) for b in books_meta)
    if os.path.exists(DD_PATH) and not _hidden_total:
        raise SystemExit('dedupe.json is present but no hadith matched it: refusing to publish a build without the cross-book dedupe')

    json.dump({'books': books_meta, 'totalHadith': total, 'totalShown': total - _hidden_total,
               'totalHidden': _hidden_total, 'totalNarrators': len(narrs),
               'totalGraded': sum(b.get('graded', 0) for b in books_meta)},
              open(f'{outdir}/catalog.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    # light index for the narrators page: [num, name, count, comp]
    json.dump([[n['num'], n['name'], n['count'], n['comp']] for n in narrs],
              open(f'{outdir}/narr-list.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    # name -> number shards (16), so a hadith page loads only what its chain needs
    def shard(name):
        return sum(ord(c) for c in name) % 16
    shards = [{} for _ in range(16)]
    for n in narrs:
        shards[shard(n['name'])][n['name']] = n['num']
    for i, sh in enumerate(shards):
        json.dump(sh, open(f'{outdir}/narr-num-{i}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    CHN = 200
    for k0 in range(0, len(narrs), CHN):
        part = {'num': [], 'refs': [], 'rows': []}
        for n in narrs[k0:k0 + CHN]:
            part['num'].append(n['num'])
            part['refs'].append(nref.get(n['key'], []))
            part['rows'].append([n['name'], n['count'], n['comp'], n['up'], n['down']])
        json.dump(part, open(f'{outdir}/narr-refs-{k0 // CHN + 1}.json', 'w', encoding='utf-8'),
                  ensure_ascii=False, separators=(',', ':'))
    print('narr chunks', (len(narrs) + CHN - 1) // CHN, 'narrators', len(narrs),
          'refs total', sum(len(v) for v in nref.values()), flush=True)
    print('TOTAL', total, 'narrators', len(narrs), flush=True)



# ---------------- packaging: chunks, indexes, wird, quiz, hero ----------------
def package(outdir):
    import random
    random.seed(5)
    CH = 1500
    cat = json.load(open(f'{outdir}/catalog.json', encoding='utf-8'))
    for b in cat['books']:
        slug = b['slug']
        d = json.load(open(f'{outdir}/{slug}.json', encoding='utf-8'))
        n, c, t = d['n'], d['c'], d['t']
        g = d.get('g') or [None] * len(n)
        b['nlist'] = ','.join(str(x) for x in n)
        b['chunks'] = 0
        for k in range(0, len(n), CH):
            part = {'n': n[k:k + CH], 'c': c[k:k + CH], 't': t[k:k + CH]}
            if any(x for x in g[k:k + CH]):
                part['g'] = g[k:k + CH]
            x = d.get('x') or [None] * len(n)
            if any(x[k:k + CH]):
                part['x'] = x[k:k + CH]
            json.dump(part, open(f'{outdir}/{slug}-{k // CH + 1}.json', 'w', encoding='utf-8'),
                      ensure_ascii=False, separators=(',', ':'))
            b['chunks'] += 1
        ix = json.load(open(f'{outdir}/{slug}-ix.json', encoding='utf-8'))
        json.dump({'slug': slug, 'n': ix['n'], 'c': ix['c'], 's': ix['s'], 'h': ix.get('h')},
                  open(f'{outdir}/{slug}-ix.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        ranges = []
        for i, cid in enumerate(c):
            if ranges and ranges[-1][0] == cid:
                ranges[-1][2] = i + 1
            else:
                ranges.append([cid, i, i + 1])
        b['chapmap'] = ranges
        os.remove(f'{outdir}/{slug}.json')
    json.dump(cat, open(f'{outdir}/catalog.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    allh = []
    for b in cat['books']:
        slug = b['slug']
        for k in range(1, b['chunks'] + 1):
            d = json.load(open(f'{outdir}/{slug}-{k}.json', encoding='utf-8'))
            for i in range(len(d['n'])):
                allh.append({'b': slug, 'bt': b['title'], 'n': d['n'][i], 't': d['t'][i]})
    pool = [h for h in allh if 60 <= len(h['t']) <= 700]
    random.shuffle(pool)
    json.dump([{'b': h['b'], 'bt': h['bt'], 'n': h['n'], 't': h['t']} for h in pool[:366]],
              open(f'{outdir}/wird-full.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    titles = [b['title'] for b in cat['books']]
    cands = [h for h in allh if 60 <= len(h['t']) <= 420]
    random.shuffle(cands)
    qs = []
    for h in cands[:70]:
        opts = [h['bt']] + random.sample([t for t in titles if t != h['bt']], 3)
        random.shuffle(opts)
        qs.append({'q': 'من أي كتاب هذا الحديث؟', 'text': h['t'][:150] + ('…' if len(h['t']) > 150 else ''),
                   'opts': opts, 'a': opts.index(h['bt']), 'ref': h['b'] + str(h['n'])})
    random.shuffle(qs)
    json.dump(qs, open(f'{outdir}/quiz-full.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    bk = json.load(open(f'{outdir}/bukhari-1.json', encoding='utf-8'))
    i0 = bk['n'].index(1)
    json.dump({'n': 1, 'b': 'bukhari', 'book': 'صحيح البخاري', 't': bk['t'][i0],
               'stats': {'hadith': cat.get('totalShown', cat['totalHadith']), 'all': cat['totalHadith'], 'hidden': cat.get('totalHidden', 0), 'narr': cat['totalNarrators'], 'books': len(cat['books']),
                         'chapters': sum(len(x['chapters']) for x in cat['books'])}},
              open(f'{outdir}/hero-full.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('packaged', sum(b['chunks'] for b in cat['books']), 'chunks', flush=True)


main(sys.argv[1] if len(sys.argv) > 1 else 'full')
package(sys.argv[1] if len(sys.argv) > 1 else 'full')
