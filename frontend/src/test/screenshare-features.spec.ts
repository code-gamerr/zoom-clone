import { test, expect, type Browser, type Page } from "@playwright/test";

/**
 * Screen share, whiteboard, raise-hand, and share-permission suite.
 * getDisplayMedia is stubbed with a canvas stream so headless Chromium works.
 */

async function installFakeDisplayMedia(page: Page) {
  await page.addInitScript(() => {
    const orig = navigator.mediaDevices?.getDisplayMedia?.bind(navigator.mediaDevices);
    if (!navigator.mediaDevices) return;
    navigator.mediaDevices.getDisplayMedia = async () => {
      const canvas = document.createElement("canvas");
      canvas.width = 640;
      canvas.height = 360;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#1a73e8";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "#fff";
        ctx.font = "28px sans-serif";
        ctx.fillText("FAKE SCREEN SHARE", 140, 180);
      }
      // captureStream keeps a live video track for WebRTC replaceTrack.
      const stream = (canvas as HTMLCanvasElement & { captureStream: (fps?: number) => MediaStream }).captureStream(15);
      return stream;
    };
    // Keep original available for debugging if needed.
    (window as unknown as { __origGetDisplayMedia?: typeof orig }).__origGetDisplayMedia = orig;
  });
}

function shareBtn(page: Page) {
  return page.getByRole("button", { name: /^(Share|Stop Share)$/, exact: true });
}

async function createMeeting(page: Page): Promise<string> {
  const res = await page.request.post("/api/meetings", {
    data: { title: "E2E Share", scheduledStartAt: null },
  });
  expect(res.ok()).toBeTruthy();
  const body = (await res.json()) as { meeting: { code: string } };
  return body.meeting.code;
}

async function joinAs(page: Page, code: string, name: string) {
  await page.goto(`/meeting/${code}`);
  await page.getByPlaceholder("Your Name").fill(name);
  await page.getByRole("button", { name: "Join", exact: true }).click();
  await expect(page.getByRole("button", { name: "Audio", exact: true })).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByText(name, { exact: false }).first()).toBeVisible({ timeout: 20_000 });
}

async function newMediaPage(browser: Browser): Promise<Page> {
  const context = await browser.newContext({
    ignoreHTTPSErrors: true,
    permissions: ["camera", "microphone"],
  });
  const page = await context.newPage();
  await installFakeDisplayMedia(page);
  return page;
}

test.describe("screen share and related features", () => {
  test("share start/stop + whiteboard + raise hand", async ({ page }) => {
    await installFakeDisplayMedia(page);
    const code = await createMeeting(page);
    await joinAs(page, code, "Share Host");

    // Start screen share
    await shareBtn(page).click();
    await expect(page.getByText("Sharing your screen")).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(/\(Sharing\)/)).toBeVisible();
    await expect(shareBtn(page)).toHaveAttribute("title", "Stop Share");

    // Cannot toggle camera while sharing
    await page.getByRole("button", { name: "Video", exact: true }).click();
    await expect(page.getByText("Stop sharing before toggling camera")).toBeVisible();

    // Stop share
    await shareBtn(page).click();
    await expect(page.getByText("Screen share stopped")).toBeVisible({ timeout: 10_000 });
    await expect(shareBtn(page)).toHaveAttribute("title", "Share Screen");

    // Whiteboard via Share menu
    await page.getByRole("button", { name: "Share options" }).click();
    await page.getByRole("button", { name: /Whiteboard/ }).click();
    await expect(page.getByText("Whiteboard open")).toBeVisible();
    await expect(page.getByText(/Whiteboard — shared/)).toBeVisible();

    // Close whiteboard
    await page.getByRole("button", { name: "Share options" }).click();
    await page.getByRole("button", { name: /Whiteboard/ }).click();
    await expect(page.getByText("Whiteboard closed")).toBeVisible();

    // Raise hand via React flyout
    await page.getByRole("button", { name: "React", exact: true }).click();
    await page.getByRole("button", { name: "Raise Hand" }).click();
    await expect(page.getByText("✋").first()).toBeVisible({ timeout: 10_000 });
  });

  test("guest cannot share when host disables Share Screen", async ({ browser }) => {
    const host = await newMediaPage(browser);
    const guest = await newMediaPage(browser);
    try {
      const code = await createMeeting(host);
      await joinAs(host, code, "Host Sec");
      await joinAs(guest, code, "Guest Sec");

      await expect(guest.getByText("Host Sec")).toBeVisible({ timeout: 30_000 });

      // Guest can share initially
      await shareBtn(guest).click();
      await expect(guest.getByText("Sharing your screen")).toBeVisible({ timeout: 10_000 });
      await shareBtn(guest).click();
      await expect(guest.getByText("Screen share stopped")).toBeVisible({ timeout: 10_000 });

      // Host disables share for participants
      await host.getByRole("button", { name: "Host tools" }).click();
      await host.getByTestId("security-menu").getByText("Share Screen", { exact: true }).click();
      await host.locator(".fixed.inset-0.z-10").first().click();

      // Guest share blocked
      await expect(shareBtn(guest)).toBeDisabled({ timeout: 15_000 });
      await expect(shareBtn(guest)).toHaveAttribute(
        "title",
        "The host has disabled screen sharing for participants",
      );
    } finally {
      await host.context().close();
      await guest.context().close();
    }
  });

  test("host share is visible to guest peer", async ({ browser }) => {
    const host = await newMediaPage(browser);
    const guest = await newMediaPage(browser);
    try {
      const code = await createMeeting(host);
      await joinAs(host, code, "Host Cast");
      await joinAs(guest, code, "Guest Watch");

      await expect(guest.getByText("Host Cast")).toBeVisible({ timeout: 30_000 });

      await shareBtn(host).click();
      await expect(host.getByText("Sharing your screen")).toBeVisible({ timeout: 10_000 });
      await expect(host.getByText(/Host Cast \(Sharing\)/)).toBeVisible();

      // Guest should keep / gain a remote video stream from host
      await expect
        .poll(
          async () =>
            guest.evaluate(() => {
              const videos = Array.from(document.querySelectorAll("video"));
              return videos.some((v) => {
                const s = v.srcObject as MediaStream | null;
                return Boolean(s && s.getVideoTracks().some((t) => t.readyState === "live"));
              });
            }),
          { timeout: 25_000 },
        )
        .toBe(true);
    } finally {
      await host.context().close();
      await guest.context().close();
    }
  });

  test("shared whiteboard opens for both peers + strokes sync", async ({ browser }) => {
    const host = await newMediaPage(browser);
    const guest = await newMediaPage(browser);
    try {
      const code = await createMeeting(host);
      await joinAs(host, code, "Host Board");
      await joinAs(guest, code, "Guest Board");

      await expect(guest.getByText("Host Board")).toBeVisible({ timeout: 30_000 });

      // Host opens whiteboard → guest must see it too
      await host.getByRole("button", { name: "Share options" }).click();
      await host.getByRole("button", { name: /Whiteboard/ }).click();
      await expect(host.getByText(/Whiteboard — shared/)).toBeVisible();
      await expect(guest.getByText(/Whiteboard — shared/)).toBeVisible({ timeout: 15_000 });

      // Host draws a stroke
      const hostCanvas = host.locator("canvas").first();
      const box = await hostCanvas.boundingBox();
      expect(box).toBeTruthy();
      if (!box) return;
      await host.mouse.move(box.x + 40, box.y + 40);
      await host.mouse.down();
      await host.mouse.move(box.x + 180, box.y + 120, { steps: 12 });
      await host.mouse.up();

      // Guest canvas should receive ink (non-blank pixels)
      await expect
        .poll(
          async () =>
            guest.evaluate(() => {
              const canvas = document.querySelector("canvas");
              if (!canvas) return 0;
              const ctx = canvas.getContext("2d");
              if (!ctx) return 0;
              const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
              let ink = 0;
              for (let i = 0; i < data.length; i += 16) {
                // count non-white / non-transparent samples
                if (data[i + 3] > 0 && (data[i] < 250 || data[i + 1] < 250 || data[i + 2] < 250)) {
                  ink++;
                }
              }
              return ink;
            }),
          { timeout: 15_000 },
        )
        .toBeGreaterThan(0);
    } finally {
      await host.context().close();
      await guest.context().close();
    }
  });
});
