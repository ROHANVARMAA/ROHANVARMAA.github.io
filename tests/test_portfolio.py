"""Browser-level smoke tests for the static portfolio."""
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import os
import threading
from playwright.sync_api import sync_playwright, Error as PlaywrightError
import pytest

ROOT = Path(__file__).resolve().parents[1]

@pytest.fixture(scope="module")
def browser_and_url():
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(ROOT)))
    thread = threading.Thread(target=server.serve_forever, daemon=True); thread.start()
    with sync_playwright() as p:
        executable = os.environ.get("CHROMIUM_EXECUTABLE")
        if not executable and not Path(p.chromium.executable_path).is_file():
            executable = shutil.which("chromium") or shutil.which("google-chrome")
        try:
            browser = p.chromium.launch(headless=True, executable_path=executable, args=["--no-sandbox"])
        except PlaywrightError as exc:
            server.shutdown(); server.server_close()
            pytest.skip("Chromium unavailable; install via python -m playwright install chromium")
        yield browser, f"http://127.0.0.1:{server.server_port}/"
        browser.close()
    server.shutdown(); server.server_close()

def open_page(browser, url, width, height, reduced="reduce"):
    page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion=reduced)
    errors=[]; failures=[]
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda res: failures.append((res.url,res.status)) if res.url.startswith(url) and res.status>=400 else None)
    page.goto(url, wait_until="networkidle")
    page.evaluate("document.fonts.ready")
    assert not errors, errors
    assert not failures, failures
    return page

def test_desktop_content_and_fonts(browser_and_url):
    browser,url=browser_and_url
    page=open_page(browser,url,1440,1000)
    assert page.title().startswith("Rohan Varma")
    assert page.locator("h1").count()==1
    assert page.get_by_role("heading",name="Music Intelligence Lab").is_visible()
    assert page.get_by_role("link",name="Open dashboard").get_attribute("href")=="https://rohan-music-intelligence.streamlit.app/"
    assert page.evaluate("document.fonts.check('700 40px Space Grotesk') && document.fonts.check('400 15px Inter')")
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    assert page.locator('link[rel="canonical"]').get_attribute("href")=="https://rohanvarmaa.github.io/"
    page.close()

def test_details_and_resume(browser_and_url):
    browser,url=browser_and_url
    page=open_page(browser,url,1280,900)
    page.locator("summary").click()
    assert page.locator("details").evaluate("(el) => el.open")
    assert page.get_by_text("Free Music Archive metadata is licensed",exact=False).is_visible()
    response=page.request.get(url+"ROHAN_RESUME.pdf")
    assert response.status==200 and response.body().startswith(b"%PDF")
    for anchor in page.locator('a[href^="#"]').all():
        target=anchor.get_attribute("href").strip("#")
        assert page.locator(f"[id='{target}']").count()==1
    page.close()

@pytest.mark.parametrize("width", [360,390,768])
def test_mobile_layout_and_navigation(browser_and_url,width):
    browser,url=browser_and_url
    page=open_page(browser,url,width,844)
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    if width<=740:
        menu=page.get_by_role("button",name="Menu")
        menu.click(); assert menu.get_attribute("aria-expanded")=="true"
        page.get_by_role("navigation").get_by_role("link",name="Work",exact=True).click()
        assert menu.get_attribute("aria-expanded")=="false"
        assert page.url.endswith("#work")
        menu.click(); page.keyboard.press("Escape")
        assert menu.get_attribute("aria-expanded")=="false"
    page.close()

def test_keyboard_and_no_script(browser_and_url):
    browser,url=browser_and_url
    page=open_page(browser,url,1280,900)
    page.keyboard.press("Tab")
    assert page.evaluate("document.activeElement.textContent.trim()")=="Skip to content"
    page.close()
    page=browser.new_page(java_script_enabled=False,viewport={"width":390,"height":844})
    page.goto(url)
    assert page.get_by_role("navigation").get_by_role("link",name="Work",exact=True).is_visible()
    assert page.get_by_role("heading",name="Music Intelligence Lab").is_visible()
    page.close()

@pytest.mark.parametrize("width", [1440,390])
def test_research_and_interactive_skills(browser_and_url, width):
    browser,url=browser_and_url
    page=open_page(browser,url,width,900)
    assert page.get_by_text("Jan 2026 – May 2026",exact=True).count()==1
    assert page.evaluate("document.fonts.check('800 60px Syne')")
    category=page.get_by_role("button",name="Languages & databases")
    category.click()
    assert category.get_attribute("aria-pressed")=="true"
    category.click()
    assert category.get_attribute("aria-pressed")=="false"
    if os.environ.get("PORTFOLIO_SCREENSHOTS"):
        page.evaluate("window.scrollTo(0,0)")
        page.screenshot(path=f"/tmp/{width}.png", full_page=True)
    page.close()
