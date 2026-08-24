import { test, expect, type Browser, type Page } from "@playwright/test";

/**
 * Full feature suite against the local FastAPI backend + mesh WebRTC.
 * Uses Chromium fake mic/camera devices.
 */

function audioBtn(page: Page) {
  return page.getByRole("button", { name: "Audio", exact: true });
}

function videoBtn(page: Page) {
  return page.getByRole("button", { name: "Video", exact: true });
}

async function createMeeting(page: Page): Promise<string> {
  const res = await page.request.post("/api/meetings", {
    data: { title: "E2E Features", scheduledStartAt: null },
  });
  expect(res.ok()).toBeTruthy();
  const body = (await res.json()) as { meeting: { code: string } };
  return body.meeting.code;
}

async function joinAs(page: Page, code: string, name: string) {
  await page.goto(`/meeting/${code}`);
  await page.getByPlaceholder("Your Name").fill(name);
  await page.getByRole("button", { name: "Join", exact: true }).click();
  await expect(audioBtn(page)).toBeVisible({ timeout: 30_000 });
  // Wait until the socket has joined (name appears on a tile / top chrome).
  await expect(page.getByText(name, { exact: false }).first()).toBeVisible({ timeout: 20_000 });
}

async function sendChat(page: Page, text: string) {
  await page.getByRole("button", { name: "Chat", exact: true }).click();
  const box = page.getByPlaceholder("Type message here...");
  await expect(box).toBeVisible();
  await box.fill(text);
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText(text)).toBeVisible({ timeout: 15_000 });
}

async function localMediaState(page: Page) {
  return page.evaluate(() => {
    const videos = Array.from(document.querySelectorAll("video"));
    for (const v of videos) {
      const stream = v.srcObject as MediaStream | null;
      if (!stream) continue;
      const audio = stream.getAudioTracks();
      const video = stream.getVideoTracks();
      if (audio.length || video.length) {
        return {
          audioLive: audio.some((t) => t.readyState === "live"),
          audioEnabled: audio.some((t) => t.enabled),
          videoLive: video.some((t) => t.readyState === "live"),
          videoEnabled: video.some((t) => t.enabled),
          audioCount: audio.length,
          videoCount: video.length,
        };
      }
    }
    return null;
  });
}

test.describe("local meeting features", () => {
  test("mic + camera toggle + chat + react + poll + record", async ({ page }) => {
    const code = await createMeeting(page);
    await joinAs(page, code, "Host Features");

    // Media acquired (fake devices)
    await expect
      .poll(async () => localMediaState(page), { timeout: 20_000 })
      .toMatchObject({
        audioLive: true,
        audioEnabled: true,
        videoLive: true,
        videoEnabled: true,
      });

    // Mute
    await audioBtn(page).click();
    await expect.poll(async () => (await localMediaState(page))?.audioEnabled).toBe(false);
    await expect(audioBtn(page)).toHaveAttribute("title", "Unmute");

    // Unmute
    await audioBtn(page).click();
    await expect.poll(async () => (await localMediaState(page))?.audioEnabled).toBe(true);

    // Stop video
    await videoBtn(page).click();
    await expect
      .poll(async () => {
        const s = await localMediaState(page);
        return s ? s.videoCount === 0 || s.videoEnabled === false : null;
      })
      .toBe(true);
    await expect(videoBtn(page)).toHaveAttribute("title", "Start Video");

    // Start video again
    await videoBtn(page).click();
    await expect
      .poll(async () => {
        const s = await localMediaState(page);
        return Boolean(s?.videoLive && s.videoEnabled);
      })
      .toBe(true);

    // Chat
    await sendChat(page, "Feature test hello");

    // Reaction
    await page.getByRole("button", { name: "React", exact: true }).click();
    await page.getByRole("button", { name: "👍" }).click();

    // Poll + Record live under the More menu
    await page.getByRole("button", { name: "More", exact: true }).click();
    await page.getByRole("button", { name: "Polling" }).click();
    await page.getByRole("button", { name: "Create a Poll" }).click();
    await page.getByPlaceholder("Poll question").fill("Working?");
    await page.getByPlaceholder("Option 1").fill("Yes");
    await page.getByPlaceholder("Option 2").fill("No");
    await page.getByRole("button", { name: "Launch" }).click();
    await page.getByRole("button", { name: /^Yes/ }).click();
    await expect(page.getByText("100%")).toBeVisible({ timeout: 15_000 });

    await page.getByRole("button", { name: "More", exact: true }).click();
    await page.getByRole("button", { name: "Record" }).click();
    await expect(page.getByText("Recording", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "More", exact: true }).click();
    await page.getByRole("button", { name: "Stop recording" }).click();
    await expect(page.getByText("Recording", { exact: true })).toBeHidden();

    // Host tools / lock
    await page.getByRole("button", { name: "Host tools" }).click();
    await page.getByTestId("security-menu").getByText("Lock Meeting", { exact: true }).click();
  });

  test("two peers: both see each other + host mute guest", async ({ browser }) => {
    const host = await newMediaPage(browser);
    const guest = await newMediaPage(browser);
    try {
      const code = await createMeeting(host);
      await joinAs(host, code, "Host Peer");
      await joinAs(guest, code, "Guest Peer");

      await expect(host.getByText("Guest Peer")).toBeVisible({ timeout: 30_000 });
      await expect(guest.getByText("Host Peer")).toBeVisible({ timeout: 30_000 });

      // Both get local media
      await expect.poll(async () => (await localMediaState(host))?.audioLive).toBe(true);
      await expect.poll(async () => (await localMediaState(guest))?.audioLive).toBe(true);

      // Guest chat visible on host
      await sendChat(guest, "hi from guest");
      await host.getByRole("button", { name: "Chat", exact: true }).click();
      await expect(host.getByText("hi from guest")).toBeVisible({ timeout: 15_000 });

      // Host disable unmute → guest force-muted
      await host.getByRole("button", { name: "Host tools" }).click();
      await host
        .getByTestId("security-menu")
        .getByText("Unmute Themselves", { exact: true })
        .click();
      await host.locator(".fixed.inset-0.z-10").first().click();

      await expect
        .poll(async () => (await localMediaState(guest))?.audioEnabled, { timeout: 15_000 })
        .toBe(false);
    } finally {
      await host.context().close();
      await guest.context().close();
    }
  });

  test("pre-join mic/cam off carries into meeting", async ({ page }) => {
    const code = await createMeeting(page);
    await page.goto(`/meeting/${code}`);
    await page.getByPlaceholder("Your Name").fill("Quiet Joiner");

    // Toggle pre-join mic + cam off (bottom of preview)
    const toggles = page.locator(".absolute.bottom-4 button");
    await toggles.nth(0).click(); // mic
    await toggles.nth(1).click(); // cam
    await page.getByRole("button", { name: "Join", exact: true }).click();
    await expect(audioBtn(page)).toBeVisible({ timeout: 30_000 });

    await expect(audioBtn(page)).toHaveAttribute("title", "Unmute");
    await expect(videoBtn(page)).toHaveAttribute("title", "Start Video");
  });

  test("waiting room: guest held then admitted by host", async ({ browser }) => {
    const host = await newMediaPage(browser);
    const guest = await newMediaPage(browser);
    try {
      const code = await createMeeting(host);
      await joinAs(host, code, "WR Host");

      await host.getByRole("button", { name: "Host tools" }).click();
      await host
        .getByTestId("security-menu")
        .getByText("Enable Waiting Room", { exact: true })
        .click();
      await host.locator(".fixed.inset-0.z-10").first().click();

      await guest.goto(`/meeting/${code}`);
      await guest.getByPlaceholder("Your Name").fill("WR Guest");
      await guest.getByRole("button", { name: "Join", exact: true }).click();
      await expect(
        guest.getByText("Please wait, the host will let you in soon."),
      ).toBeVisible({ timeout: 30_000 });

      await host.getByRole("button", { name: /^\d+ Participants$/ }).click();
      await expect(host.getByText("WR Guest")).toBeVisible({ timeout: 15_000 });
      await host.getByRole("button", { name: "Admit" }).click();

      await expect(audioBtn(guest)).toBeVisible({ timeout: 30_000 });
      await expect(guest.getByText("WR Host")).toBeVisible({ timeout: 20_000 });
    } finally {
      await host.context().close();
      await guest.context().close();
    }
  });
});

async function newMediaPage(browser: Browser): Promise<Page> {
  const context = await browser.newContext({
    ignoreHTTPSErrors: true,
    permissions: ["camera", "microphone"],
  });
  return context.newPage();
}
