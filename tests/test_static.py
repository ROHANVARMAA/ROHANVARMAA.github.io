from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse
import re
ROOT = Path(__file__).resolve().parents[1]
class Page(HTMLParser):
    def __init__(self):
        super().__init__(); self.elements=[]; self.feed((ROOT/"index.html").read_text())
    def handle_starttag(self, tag, attrs): self.elements.append((tag,dict(attrs)))
def test_local_assets_and_anchors():
    page=Page()
    ids=[a['id'] for t,a in page.elements if 'id' in a]
    assert len(ids)==len(set(ids))
    assert len([1 for t,a in page.elements if t=="h1"])==1
    for t,a in page.elements:
        for key in ('href','src'):
            value=a.get(key,'')
            if value.startswith('#'): assert value[1:] in ids
            elif value and not urlparse(value).scheme:
                    path=ROOT/urlparse(value).path
                    if path.is_dir(): path=path/"index.html"
                    assert path.is_file(),value
    for t,a in page.elements:
        if t=='img': assert a.get('alt')
def test_font_files_and_licenses():
    css=(ROOT/"assets/style.css").read_text()
    for filename in re.findall(r'url\(fonts/([^)]*)\)',css):
        assert (ROOT/"assets/fonts"/filename).read_bytes()[:4]==b"wOF2"
    for family in ("inter","space-grotesk","syne"):
        assert "SIL OPEN FONT LICENSE" in (ROOT/"assets/fonts"/(family+"-OFL.txt")).read_text()
def test_metadata_and_resume():
    page=Page(); elements=page.elements
    assert any(t=="link" and a.get("rel")=="canonical" and a.get("href")=="https://rohanvarmaa.github.io/" for t,a in elements)
    assert any(t=="meta" and a.get("name")=="description" for t,a in elements)
    assert (ROOT/"ROHAN_RESUME.pdf").read_bytes().startswith(b"%PDF")
    assert "sitemap.xml" in (ROOT/"robots.txt").read_text()
def test_verified_metrics():
    html=(ROOT/"index.html").read_text()
    for number in ("20.2","0.732","0.584","24.7%","12.2%","1,711","8,000","2,309","11 passing"):
        assert number in html
    for private in ("Halil Kilicoglu","Cantaloupe","602","Rate My Crib","ratemycrib"):
        assert private.lower() not in html.lower()

def test_academic_projects():
    html=(ROOT/"index.html").read_text()
    for title in ("NBA Player Performance Analysis","Book Ratings &amp; Bestseller Popularity","Music Mood &amp; Theme Dataset"):
        assert title in html
    for link in ("https://github.com/Data-Dunkers/data/blob/main/NBA/player/nba_player_stats_2024-2025.csv","https://github.com/ROHANVARMAA/is310-coding-assignments/tree/main/pandas-eda","https://github.com/ROHANVARMAA/is310-coding-assignments/tree/main/music_dataset"):
        assert link in html

def test_intelligenc_prototype_disclosure():
    html=(ROOT/"index.html").read_text()
    assert "Intelligenc" in html and "AI-assisted prototype" in html
    assert "public deployment and runtime verification are not yet available" in html
