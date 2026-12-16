from pathlib import Path
import os
import tempfile
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent.parent
out = Path(tempfile.mkdtemp(prefix="resourcelab-test-"))
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    page = browser.new_page(viewport={"width":1440,"height":1050}, accept_downloads=True)
    errors=[]
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("dialog", lambda dialog: dialog.accept())
    page.goto((root / "index.html").as_uri())
    assert page.locator("#safe-status").inner_text() == "Safe"
    page.screenshot(path=str(out / "desktop.png"), full_page=True)
    page.click("#trace-next")
    assert "Step 2" in page.locator("#step-counter").inner_text()
    page.click("#trace-end")
    assert page.locator("#trace-title").inner_text() == "Safe state"
    page.select_option("#process-select","P4")
    page.fill("#qty-0","3")
    page.fill("#qty-1","3")
    page.click("#request-button")
    assert "Rolled back" in page.locator("#action-feedback").inner_text()
    assert "Available [3, 3, 2]" in page.locator(".matrix tfoot").inner_text()
    page.select_option("#process-select","P1")
    page.fill("#qty-0","1")
    page.fill("#qty-2","2")
    page.click("#request-button")
    assert "granted" in page.locator("#action-feedback").inner_text()
    assert "Available [2, 3, 0]" in page.locator(".matrix tfoot").inner_text()
    page.select_option("#scenario-select","unsafe")
    assert page.locator("#safe-status").inner_text() == "Unsafe"
    assert page.locator("#deadlock-status").inner_text() == "Clear"
    page.select_option("#scenario-select","deadlock")
    assert page.locator("#deadlock-status").inner_text() == "Detected"
    page.screenshot(path=str(out / "deadlock.png"), full_page=True)
    page.click("#terminate-button")
    assert page.locator("#deadlock-status").inner_text() == "Clear"
    assert page.locator("#process-select").input_value() == "P1"
    page.click("#retry-button")
    assert "granted" in page.locator("#action-feedback").inner_text()
    page.click("#complete-button")
    assert page.locator("#active-count").inner_text() == "0 / 2"
    page.click("#reset-button")
    assert page.locator("#deadlock-status").inner_text() == "Detected"
    page.click("#custom-button")
    page.fill("#custom-name","Browser test")
    page.fill("#custom-processes","3")
    page.fill("#custom-resources","1")
    page.click("#resize-grid")
    page.fill("#total-0","4")
    page.fill("#allocation-0-0","3")
    page.fill("#max-0-0","2")
    page.click("#scenario-form button[type=submit]")
    assert "Allocation exceeds Max" in page.locator("#custom-error").inner_text()
    page.fill("#max-0-0","4")
    page.click("#scenario-form button[type=submit]")
    assert page.locator("#scenario-name").inner_text()=="Browser test"
    with page.expect_download() as download_info:
        page.click("#export-button")
    dl=download_info.value
    assert dl.suggested_filename == "resourcelab-state.json"
    dl.save_as(str(out / "state.json"))
    page.select_option("#scenario-select","classic")
    page.locator("#import-file").set_input_files(str(out / "state.json"))
    assert page.locator("#scenario-name").inner_text()=="Browser test"
    page.set_viewport_size({"width":390,"height":844})
    page.select_option("#scenario-select","classic")
    page.screenshot(path=str(out / "mobile.png"), full_page=True)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    assert not errors, errors
    browser.close()
print("Browser smoke test passed: offline load, trace, avoidance grant & rollback, unsafe/non-deadlock, detection & recovery, custom scenario, validation, import/export, mobile fit.")
