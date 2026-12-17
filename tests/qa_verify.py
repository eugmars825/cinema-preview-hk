import json
import re
import time
import urllib.request
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:4173/"
CJK_RE = re.compile(r"[\u4e00-\u9fff]")

STRAY_EN_FORBIDDEN_IN_ZH = [
    "SITTING EYE HEIGHT",
    "OPTICAL REFERENCE",
    "SUBTITLE SAFE ZONE",
    "QUICK SWITCH",
    "CALIBRATE · SAVE LOCAL",
    "ROW CENTER TILT",
    "SCREEN DIRECTION",
    "CROSS AISLE",
    "BOOK SEATS",
    "Pure View",
    "Show Controls",
    "Choose Seat",
    "Enter 3D View",
    "Guide to Book",
]


def check_no_overflow(page, label):
    dims = page.evaluate(
        "() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth, bw: document.body.getBoundingClientRect().width })"
    )
    assert dims["sw"] <= dims["iw"], f"[{label}] Horizontal overflow: scrollWidth={dims['sw']} > innerWidth={dims['iw']}"
    return dims


def get_body_text_without_lang_btn(page):
    return page.evaluate(
        """() => {
            const clone = document.body.cloneNode(true);
            clone.querySelectorAll('[data-testid="lang-switch-btn"]').forEach(el => el.remove());
            return clone.innerText || '';
        }"""
    )


def main():
    console_errors = []
    page_errors = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 390, "height": 844})
        page = context.new_page()

        page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
        page.on("pageerror", lambda err: page_errors.append(str(err)))

        t0 = time.perf_counter()
        page.goto(URL, wait_until="domcontentloaded")
        dom_loaded_ms = (time.perf_counter() - t0) * 1000
        page.wait_for_selector('[data-testid="lang-switch-btn"]')
        page.wait_for_timeout(600)

        # 1. Verify zh-HK initial Step 1 (Movie + Cinema) & persistent full-bleed canvas
        assert page.get_attribute("html", "lang") == "zh-HK"
        check_no_overflow(page, "zh-390-step1-cinema")
        assert page.locator("canvas").count() == 1

        # Test Now Showing + Upcoming movie switch, mouse-drag scroll & selection on Step 1
        rail = page.get_by_test_id("movie-carousel-rail")
        rail_box = rail.bounding_box()
        assert rail_box is not None
        page.mouse.move(rail_box["x"] + rail_box["width"] * 0.78, rail_box["y"] + 40)
        page.mouse.down()
        page.mouse.move(rail_box["x"] + rail_box["width"] * 0.15, rail_box["y"] + 40, steps=10)
        page.mouse.up()
        page.wait_for_timeout(150)
        assert rail.evaluate("el => el.scrollLeft") > 0, "Movie carousel did not scroll on mouse drag"
        page.mouse.move(rail_box["x"] + rail_box["width"] * 0.15, rail_box["y"] + 40)
        page.mouse.down()
        page.mouse.move(rail_box["x"] + rail_box["width"] * 0.85, rail_box["y"] + 40, steps=10)
        page.mouse.up()
        page.wait_for_timeout(150)

        page.get_by_role("button", name="即將上映", exact=True).click()
        page.wait_for_timeout(150)
        assert page.get_by_test_id("movie-card-jumanji-open-world").is_visible()
        page.get_by_role("button", name="現正上映", exact=True).click()
        page.wait_for_timeout(150)
        page.get_by_test_id("movie-card-dune-3").click()
        page.wait_for_timeout(200)
        zh_step1_txt = get_body_text_without_lang_btn(page)
        for bad in STRAY_EN_FORBIDDEN_IN_ZH:
            assert bad not in zh_step1_txt, f"Stray English '{bad}' found in zh-HK Step 1"

        # Step 1 -> Step 2 (Seat)
        page.get_by_test_id("step-to-seat-btn").click()
        page.wait_for_timeout(250)
        check_no_overflow(page, "zh-390-step2-seat")
        assert page.locator("canvas").count() == 1
        zh_step2_txt = get_body_text_without_lang_btn(page)
        for bad in STRAY_EN_FORBIDDEN_IN_ZH:
            assert bad not in zh_step2_txt, f"Stray English '{bad}' found in zh-HK Step 2"

        # Step 2 -> Step 3 (3D View)
        page.get_by_test_id("step-to-view-btn").click()
        page.wait_for_timeout(250)
        check_no_overflow(page, "zh-390-step3-view")
        assert page.locator("canvas").count() == 1

        # Verify dynamic movie-based quick trailer option (Dune 3 selected in Step 1)
        zh_trailer_btn = page.get_by_test_id("quick-trailer-btn")
        assert zh_trailer_btn.is_visible()
        assert "沙丘瀚戰：第三章" in zh_trailer_btn.inner_text()
        zh_trailer_btn.click()
        page.wait_for_timeout(450)
        zh_iframe = page.locator('iframe[src*="3_9vCamtuPY"]')
        assert zh_iframe.count() == 1
        zh_src = zh_iframe.get_attribute("src") or ""
        assert "mute=0" in zh_src and "controls=1" in zh_src and "enablejsapi=1" in zh_src
        zh_sound_btn = page.get_by_test_id("trailer-sound-btn")
        assert zh_sound_btn.is_visible()
        zh_sound_btn.click()
        page.wait_for_timeout(120)
        zh_sound_btn.click()
        page.wait_for_timeout(120)
        zh_box = zh_iframe.bounding_box()
        assert zh_box is not None
        assert zh_box["width"] <= 440 and zh_box["height"] <= 400, f"Unexpected zh iframe size: {zh_box}"
        assert zh_box["y"] + zh_box["height"] < 700, f"zh iframe overlaps dock area: {zh_box}"
        check_no_overflow(page, "zh-390-step3-trailer-active")
        zh_trailer_btn.click()
        page.wait_for_timeout(200)
        assert page.locator("iframe").count() == 0

        # Test Whole/Eye lens toggle + AR motion toggle + Seat stepper + Pure View + Tools on Step 3
        page.get_by_test_id("lens-toggle-btn").click()
        page.wait_for_timeout(150)
        page.get_by_test_id("lens-toggle-btn").click()
        page.wait_for_timeout(150)
        page.get_by_test_id("ar-motion-btn").click()
        page.wait_for_timeout(150)
        zh_ar_txt = get_body_text_without_lang_btn(page)
        for bad in STRAY_EN_FORBIDDEN_IN_ZH:
            assert bad not in zh_ar_txt, f"Stray English '{bad}' found in zh-HK Step 3 AR"
        page.get_by_test_id("ar-motion-btn").click()
        page.wait_for_timeout(150)

        page.get_by_label("移至右側鄰座").click()
        page.wait_for_timeout(150)
        page.get_by_test_id("immersive-toggle-btn").click()
        page.wait_for_timeout(200)
        assert page.get_by_test_id("immersive-exit-btn").is_visible()
        page.get_by_test_id("immersive-exit-btn").click()
        page.wait_for_timeout(200)

        page.get_by_test_id("tools-toggle-btn").click()
        page.wait_for_timeout(200)
        zh_tools_txt = page.locator('[role="dialog"]').inner_text()
        for bad in STRAY_EN_FORBIDDEN_IN_ZH:
            assert bad not in zh_tools_txt, f"Stray English '{bad}' found in zh-HK Tools"
        page.keyboard.press("Escape")
        page.wait_for_timeout(150)

        # Step 3 -> Step 4 (Guide to Book)
        page.get_by_test_id("step-to-book-btn").click()
        page.wait_for_timeout(250)
        check_no_overflow(page, "zh-390-step4-book")
        assert page.locator("canvas").count() == 1
        zh_step4_txt = get_body_text_without_lang_btn(page)
        assert "沙丘瀚戰：第三章" in zh_step4_txt
        for bad in STRAY_EN_FORBIDDEN_IN_ZH:
            assert bad not in zh_step4_txt, f"Stray English '{bad}' found in zh-HK Step 4"
        page.get_by_test_id("copy-seat-btn").click()
        page.wait_for_timeout(150)
        assert "已複製" in page.get_by_test_id("copy-seat-btn").inner_text()

        # Seed a CJK custom tag in localStorage to verify cross-locale custom tag never leaks CJK in EN mode
        page.evaluate(
            """() => {
                localStorage.setItem('hk-cinema-view-user-feedback-v3', JSON.stringify({
                    'premiere-elements-house-1': [{
                        id: 'user-test-cjk',
                        cinemaId: 'premiere-elements-house-1',
                        rowLabel: 'G',
                        seatNumber: 12,
                        heightCm: 173,
                        weightKg: null,
                        visualAccuracy: '非常準確',
                        legroom: '標準適中',
                        seatWidth: '標準',
                        tags: ['#銀幕超靚'],
                        createdAt: '2026-12-17T00:00:00Z'
                    }]
                }));
            }"""
        )
        page.reload(wait_until="domcontentloaded")
        page.wait_for_selector('[data-testid="lang-switch-btn"]')
        page.wait_for_timeout(350)

        # 2. Switch to EN via 1-click Top Bar button & assert ZERO CJK across ALL 4 steps + Body Fit + Calibration
        page.get_by_test_id("lang-switch-btn").click()
        page.wait_for_timeout(250)
        assert page.get_attribute("html", "lang") == "en"
        assert page.get_by_test_id("lang-switch-btn").inner_text().strip() == "繁"

        # Step 1 EN (check Now Showing & Upcoming)
        page.get_by_test_id("movie-card-avengers-doomsday").click()
        page.wait_for_timeout(150)
        en_step1_txt = get_body_text_without_lang_btn(page)
        assert not CJK_RE.findall(en_step1_txt), f"CJK leaked in EN Step 1: {en_step1_txt[:220]}"
        page.get_by_role("button", name="Upcoming", exact=True).click()
        page.wait_for_timeout(150)
        en_up_txt = get_body_text_without_lang_btn(page)
        assert not CJK_RE.findall(en_up_txt), f"CJK leaked in EN Upcoming movies: {en_up_txt[:220]}"

        # Step 2 EN (Seat + Body Fit drawer)
        page.get_by_test_id("step-to-seat-btn").click()
        page.wait_for_timeout(250)
        check_no_overflow(page, "en-390-step2-seat")
        en_step2_txt = get_body_text_without_lang_btn(page)
        assert not CJK_RE.findall(en_step2_txt), f"CJK leaked in EN Step 2: {en_step2_txt[:220]}"

        page.get_by_test_id("open-body-fit-btn").click()
        page.wait_for_timeout(220)
        en_fit_txt = get_body_text_without_lang_btn(page)
        assert not CJK_RE.findall(en_fit_txt), f"CJK leaked in EN Body Fit drawer: {en_fit_txt[:220]}"
        page.get_by_label("Close panel and return to full 3D view").click()
        page.wait_for_timeout(220)

        # Step 3 EN (3D View + Dynamic Trailer + Lens + AR + Tools + Calibration)
        page.get_by_test_id("step-to-view-btn").click()
        page.wait_for_timeout(250)
        check_no_overflow(page, "en-390-step3-view")
        en_trailer_btn = page.get_by_test_id("quick-trailer-btn")
        assert en_trailer_btn.is_visible()
        assert "Avengers: Doomsday" in en_trailer_btn.inner_text()
        en_trailer_btn.click()
        page.wait_for_timeout(450)
        en_iframe = page.locator('iframe[src*="Jc_H3d3Vk1U"]')
        assert en_iframe.count() == 1
        en_src = en_iframe.get_attribute("src") or ""
        assert "mute=0" in en_src and "controls=1" in en_src and "enablejsapi=1" in en_src
        en_sound_btn = page.get_by_test_id("trailer-sound-btn")
        assert en_sound_btn.is_visible()
        en_sound_btn_txt = en_sound_btn.inner_text()
        assert not CJK_RE.findall(en_sound_btn_txt), f"CJK leaked in EN sound button: {en_sound_btn_txt}"
        en_sound_btn.click()
        page.wait_for_timeout(120)
        assert not CJK_RE.findall(en_sound_btn.inner_text()), "CJK leaked in EN muted sound button"
        en_sound_btn.click()
        page.wait_for_timeout(120)
        en_box = en_iframe.bounding_box()
        assert en_box is not None
        assert en_box["width"] <= 440 and en_box["height"] <= 400, f"Unexpected en iframe size: {en_box}"
        assert en_box["y"] + en_box["height"] < 700, f"en iframe overlaps dock area: {en_box}"
        en_trailer_btn.click()
        page.wait_for_timeout(200)
        assert page.locator("iframe").count() == 0

        page.get_by_test_id("ar-motion-btn").click()
        page.wait_for_timeout(150)
        en_step3_txt = get_body_text_without_lang_btn(page)
        assert not CJK_RE.findall(en_step3_txt), f"CJK leaked in EN Step 3: {en_step3_txt[:220]}"
        page.get_by_test_id("ar-motion-btn").click()
        page.wait_for_timeout(150)

        page.get_by_test_id("tools-toggle-btn").click()
        page.wait_for_timeout(200)
        assert page.get_by_test_id("tools-trailer-gundam-seed-zero").is_visible()
        en_tools_txt = page.locator('[role="dialog"]').inner_text()
        assert not CJK_RE.findall(en_tools_txt), f"CJK leaked in EN Tools: {en_tools_txt[:220]}"
        page.get_by_label("Submit real-world seat comfort feedback").click()
        page.wait_for_timeout(220)
        en_cal_txt = get_body_text_without_lang_btn(page)
        assert not CJK_RE.findall(en_cal_txt), f"CJK leaked in EN Calibration: {en_cal_txt[:220]}"

        # Submit calibration report in EN, switch back to zh-HK, verify persistence
        page.get_by_role("button", name="#PunchyBass").click()
        page.get_by_label("Save seat calibration report").click()
        page.wait_for_timeout(250)

        # Step 4 EN (Guide to Book)
        page.get_by_test_id("step-to-book-btn").click()
        page.wait_for_timeout(250)
        check_no_overflow(page, "en-390-step4-book")
        en_step4_txt = get_body_text_without_lang_btn(page)
        assert not CJK_RE.findall(en_step4_txt), f"CJK leaked in EN Step 4: {en_step4_txt[:220]}"

        # Switch back to zh-HK & reload to confirm Body Fit persistence in premiere-elements-house-1
        page.get_by_test_id("lang-switch-btn").click()
        page.wait_for_timeout(200)
        page.reload(wait_until="domcontentloaded")
        page.wait_for_selector('[data-testid="lang-switch-btn"]')
        page.wait_for_timeout(350)
        assert page.get_attribute("html", "lang") == "zh-HK"

        page.get_by_test_id("step-to-seat-btn").click()
        page.wait_for_timeout(200)
        page.get_by_test_id("open-body-fit-btn").click()
        page.wait_for_timeout(220)
        studio_txt = page.get_by_label("身形與體感").inner_text()
        assert "1 / 10 份" in studio_txt or "2 / 10 份" in studio_txt
        assert "#銀幕超靚" in studio_txt
        page.get_by_label("關閉控制面板並返回全螢幕 3D").click()
        page.wait_for_timeout(200)

        # 3. Check Side-Inspector Desktop (936x938) & Wide Desktop (1440x900)
        for w, h, label in [(936, 938, "desktop-936"), (1440, 900, "desktop-1440")]:
            page.set_viewport_size({"width": w, "height": h})
            page.wait_for_timeout(250)
            check_no_overflow(page, label)
            rect = page.evaluate("() => document.querySelector('canvas')?.getBoundingClientRect()?.toJSON()")
            assert rect and rect["width"] == w and rect["height"] == h, f"[{label}] Expected full-bleed canvas, got {rect}"

        # On 936x938 Step 1 verify movie rail Next arrow scrolls movie-carousel-rail
        page.set_viewport_size({"width": 936, "height": 938})
        page.get_by_role("button", name="1 選戲院").click()
        page.wait_for_timeout(200)
        desktop_rail = page.get_by_test_id("movie-carousel-rail")
        next_btn = page.get_by_test_id("movie-rail-next")
        assert next_btn.is_visible() and next_btn.is_enabled()
        next_btn.click()
        page.wait_for_timeout(450)
        assert desktop_rail.evaluate("el => el.scrollLeft") > 0, "Movie carousel next button did not scroll"

        # 3b. Verify PWA service worker registration & active state
        sw_state = page.evaluate(
            """async () => {
                if (!('serviceWorker' in navigator)) return null;
                const reg = await Promise.race([
                    navigator.serviceWorker.ready,
                    new Promise((resolve) => setTimeout(() => resolve(null), 6000)),
                ]);
                return reg && reg.active ? reg.active.state : null;
            }"""
        )
        assert sw_state in ("activating", "activated"), f"Expected active service worker, got {sw_state}"

        browser.close()

    # 3c. Verify PWA static assets & manifest payload
    with urllib.request.urlopen(f"{URL}manifest.webmanifest", timeout=5) as resp:
        assert resp.status == 200
        manifest = json.loads(resp.read().decode("utf-8"))
        assert manifest["name"] == "Cinema Preview HK", f"Unexpected manifest name: {manifest}"
        assert manifest["display"] == "standalone", f"Unexpected manifest display: {manifest}"
        assert any(i["sizes"] == "192x192" for i in manifest.get("icons", []))
        assert any(i["sizes"] == "512x512" for i in manifest.get("icons", []))
        screenshots = manifest.get("screenshots", [])
        assert any(s.get("form_factor") == "wide" for s in screenshots), "Missing wide PWA screenshot"
        assert any(s.get("form_factor") == "narrow" for s in screenshots), "Missing narrow PWA screenshot"

    for shot in screenshots:
        rel_path = shot["src"].lstrip("./")
        with urllib.request.urlopen(f"{URL}{rel_path}", timeout=5) as resp:
            assert resp.status == 200, f"PWA screenshot {rel_path} returned {resp.status}"

    for asset_path in (
        "sw.js",
        "icons/icon.svg",
        "icons/icon-192.png",
        "icons/icon-512.png",
        "icons/icon-maskable-512.png",
        "icons/apple-touch-icon-180.png",
    ):
        with urllib.request.urlopen(f"{URL}{asset_path}", timeout=5) as resp:
            assert resp.status == 200, f"PWA asset {asset_path} returned {resp.status}"

    # 4. Synthetic HTTP probe (20 requests)
    latencies_ms = []
    statuses = []
    for _ in range(20):
        t_req = time.perf_counter()
        with urllib.request.urlopen(URL, timeout=5) as resp:
            resp.read()
            statuses.append(resp.status)
        latencies_ms.append((time.perf_counter() - t_req) * 1000)

    latencies_sorted = sorted(latencies_ms)
    p50 = latencies_sorted[len(latencies_sorted) // 2]
    p95 = latencies_sorted[int(len(latencies_sorted) * 0.95)]

    assert all(s == 200 for s in statuses), f"Non-200 HTTP statuses: {statuses}"
    assert not console_errors, f"Console errors: {console_errors}"
    assert not page_errors, f"Page errors: {page_errors}"

    print(
        json.dumps(
            {
                "passed": True,
                "console_errors": len(console_errors),
                "page_errors": len(page_errors),
                "dom_content_loaded_ms": round(dom_loaded_ms, 1),
                "http_probe_count": len(statuses),
                "http_200_rate": 1.0,
                "http_p50_ms": round(p50, 2),
                "http_p95_ms": round(p95, 2),
                "en_cjk_leaks": 0,
                "zh_stray_en_leaks": 0,
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
