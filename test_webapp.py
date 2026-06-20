"""
Playwright test for FnB Management Web App.
Uses system Chrome to avoid the Playwright browser download.
"""
from playwright.sync_api import sync_playwright, expect
import sys
import io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
BASE = "http://localhost:3000"

def run():
    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            executable_path=CHROME,
            args=["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"],
        )
        context = browser.new_context(viewport={"width": 1280, "height": 900})
        page = context.new_page()
        errors = []
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)

        passed = 0
        failed = 0

        def check(label, fn):
            nonlocal passed, failed
            try:
                fn()
                print(f"  PASS  {label}")
                passed += 1
            except Exception as e:
                print(f"  FAIL  {label}: {e}")
                failed += 1

        # ── Test 1: Root redirects to /login ─────────────────────────────────
        print("\n[ Login Page ]")
        page.goto(BASE + "/", wait_until="networkidle")
        check("root redirects to /login", lambda: expect(page).to_have_url(BASE + "/login"))

        # ── Test 2: Login page elements ───────────────────────────────────────
        check("page title", lambda: expect(page).to_have_title("FnB Management System"))
        check("brand heading visible", lambda: expect(page.get_by_role("heading", name="FnB Management")).to_be_visible())
        check("email input present", lambda: expect(page.locator("#email")).to_be_visible())
        check("password input present", lambda: expect(page.locator("#password")).to_be_visible())
        check("sign-in button present", lambda: expect(page.get_by_role("button", name="Sign in")).to_be_visible())
        check("demo credentials shown", lambda: expect(page.get_by_text("admin@fnb.local")).to_be_visible())

        # ── Test 3: Validation — empty submit ────────────────────────────────
        print("\n[ Validation ]")
        page.get_by_role("button", name="Sign in").click()
        page.wait_for_timeout(500)
        # HTML5 required fields prevent submission — still on /login
        check("stays on /login with empty fields", lambda: expect(page).to_have_url(BASE + "/login"))

        # ── Test 4: Wrong credentials ─────────────────────────────────────────
        page.fill("#email", "wrong@example.com")
        page.fill("#password", "wrongpassword")
        page.get_by_role("button", name="Sign in").click()
        page.wait_for_timeout(2000)
        check("error shown for bad credentials",
              lambda: expect(page.locator("p.text-red-700")).to_be_visible())

        # ── Test 5: Successful login — admin ──────────────────────────────────
        print("\n[ Admin Login Flow ]")
        page.fill("#email", "admin@fnb.local")
        page.fill("#password", "Admin@123456")
        page.get_by_role("button", name="Sign in").click()
        page.wait_for_url(BASE + "/dashboard", timeout=10000)
        check("redirected to dashboard", lambda: expect(page).to_have_url(BASE + "/dashboard"))

        # ── Test 6: Dashboard content ─────────────────────────────────────────
        print("\n[ Dashboard ]")
        page.wait_for_load_state("networkidle")
        check("welcome message", lambda: expect(page.get_by_text("Welcome back")).to_be_visible())
        check("70 permissions shown", lambda: expect(page.get_by_text("70", exact=True).first).to_be_visible())
        check("HQ Admin role shown", lambda: expect(page.get_by_role("main").get_by_text("HQ Admin", exact=True).first).to_be_visible())
        check("Nations module live", lambda: expect(page.get_by_text("Live").first).to_be_visible())
        check("sign-out button", lambda: expect(page.get_by_role("button", name="Sign out")).to_be_visible())

        # ── Test 7: Sign out ──────────────────────────────────────────────────
        print("\n[ Sign Out ]")
        page.get_by_role("button", name="Sign out").click()
        page.wait_for_url(BASE + "/login", timeout=5000)
        check("returns to /login after sign-out", lambda: expect(page).to_have_url(BASE + "/login"))

        # ── Summary ───────────────────────────────────────────────────────────
        print(f"\n{'='*40}")
        print(f"  Results: {passed} passed, {failed} failed")
        if errors:
            print(f"  Console errors: {len(errors)}")
            for e in errors[:5]:
                print(f"    {e}")
        print("="*40)

        page.screenshot(path=r"C:\Claude\Management_WebApp\screenshots\playwright_result.png", full_page=True)
        browser.close()
        return failed

if __name__ == "__main__":
    sys.exit(run())
