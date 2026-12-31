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
