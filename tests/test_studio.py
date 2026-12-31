from test_portfolio import browser_and_url, open_page
import os, pytest, shutil
def test_shortcuts_and_filters(browser_and_url):
    browser,url=browser_and_url
    page=open_page(browser,url,1280,860)
    page.keyboard.press("Control+k")
    page.locator("#palette input").fill("vision")
    assert "Hands-free navigation" in page.locator("#palette div").inner_text()
    page.locator("#palette input").fill("Hands")
    page.keyboard.press("Enter")
    assert not page.locator("#palette").is_visible()
    page.get_by_role("button",name="Computer vision",exact=True).click()
    assert not page.locator("#music").is_visible()
    page.locator("#vision .build").click()
    page.locator("#pose").press("End")
    assert "Next project" in page.locator("#previewPose").inner_text()
    page.locator("#shape").click()
    assert "Orbit" in page.locator("#shape").inner_text()
    page.locator("#camera").click()
    page.locator("#startCam").click()
    page.get_by_text("Camera unavailable",exact=False).wait_for(timeout=8000)
    page.locator("#stopCam").click()
    assert not page.locator("#tracker").is_visible()
    page.close()

@pytest.mark.skipif(not os.environ.get("VICTORY_Y4M"),reason="Provide a video of a two-finger pose")
def test_gesture(browser_and_url):
    current,url=browser_and_url
    browser=current.browser_type.launch(headless=True,executable_path=shutil.which("chromium"),args=["--no-sandbox","--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream","--use-file-for-fake-video-capture="+os.environ["VICTORY_Y4M"]])
    page=browser.new_page(reduced_motion="reduce")
    page.on("pageerror",lambda e:print(e))
    page.on("console",lambda m:print(m.text[:150]))
    page.goto(os.environ.get("PORTFOLIO_LIVE_URL",url))
    page.locator("#camera").click()
    page.locator("#startCam").click()
    try:
        page.get_by_text("Lower your hand",exact=True).wait_for(timeout=18000)
        assert abs(page.locator("#work").bounding_box()["y"])<200
        page.keyboard.press("Escape")
        assert page.locator("#tracker video").evaluate("el=>el.srcObject===null")
    finally:
        print(page.locator("#tracker").text_content())
        browser.close()

@pytest.mark.parametrize("width",[390,1440])
def test_demos(browser_and_url,width):
    browser,url=browser_and_url
    page=open_page(browser,url,width,900)
    page.set_default_timeout(5000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.locator("#heroCam").click()
    page.locator("#pointerMode").click()
    assert page.locator("#pointGuide").is_visible()
    page.keyboard.press("Escape")
    for card in page.locator(".entry").all():
        card.locator(".build").click()
        assert card.locator(".how").is_visible()
        card.locator(".build").click()
        if card.get_attribute("id")=="vision":
            continue
        card.locator(".demo").click()
        page.locator("#play button").first.wait_for()
        for button in page.locator("#play button").all():
            if button.is_enabled():
                button.click()
        output=page.locator("#play output").inner_text()
        assert output and "NaN" not in output
        assert page.locator("#lab").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        page.locator("#lab [data-close]").click()
    for button in page.locator(".interests button").all():
        button.click()
        assert button.get_attribute("aria-pressed")=="true"
    assert not errors,errors
    page.close()

def test_dwell(browser_and_url):
    browser,url=browser_and_url
    page=open_page(browser,url,1280,900)
    page.evaluate("""async () => {
        const {point,resetPointer}=await import('./assets/pointer.js')
        const r=document.querySelector('#role').getBoundingClientRect()
        const finger={x:1-(.18+.64*(r.left+r.width/2)/innerWidth),y:.18+.64*(r.top+r.height/2)/innerHeight}
        for (const time of [0,500,1100,2500])point(finger,time)
        resetPointer()
    }""")
    assert page.locator("#role span").inner_text()=="Data Engineering"
    page.close()

@pytest.mark.parametrize("width",[390,1440])
def test_atlas(browser_and_url,width):
    browser,url=browser_and_url
    page=open_page(browser,url,width,900)
    page.set_default_timeout(10000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.locator("#atlas .launch" if width==390 else "#atlas .art").click()
    page.locator("#files button").first.wait_for()
    assert page.url.endswith("/atlas/")
    assert page.locator("#files button").count()>=10
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    page.locator("#tour").click()
    page.locator("#exitLesson").click()
    page.locator("#query").fill("parser.js")
    page.locator("#files button").first.click()
    assert "parser.js" in page.locator("#filename").inner_text()
    page.locator("#ask").click()
    page.locator("#suggest button").first.click()
    page.locator("#conversation").filter(has_text="Atlas").wait_for()
    page.keyboard.press("Escape")
    page.locator("#open").click()
    page.locator("#demo").click()
    page.locator(".back").click()
    page.wait_for_url("**/#atlas")
    assert not errors,errors
    page.close()
