import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";

const expectedMusicLink = "https://open.spotify.com/track/1JoTjzRF0z2nuuIB7S6gLL";

async function installAudioMock(page: Page, rejectPlayback = false) {
  await page.addInitScript((shouldReject) => {
    const testWindow = window as unknown as Window & {
      __audioPlayCalls: Array<{
        src: string;
        loop: boolean;
        envelopeClickActive: boolean;
        envelopeButtonDisabled: boolean;
      }>;
      __envelopeClickActive: boolean;
    };
    testWindow.__audioPlayCalls = [];
    testWindow.__envelopeClickActive = false;

    document.addEventListener("click", (event) => {
      const target = event.target;
      if (target instanceof Element && target.closest('[data-testid="open-envelope"]')) {
        testWindow.__envelopeClickActive = true;
        window.setTimeout(() => { testWindow.__envelopeClickActive = false; }, 0);
      }
    }, true);

    HTMLMediaElement.prototype.play = function () {
      testWindow.__audioPlayCalls.push({
        src: this.getAttribute("src") ?? "",
        loop: this.loop,
        envelopeClickActive: testWindow.__envelopeClickActive,
        envelopeButtonDisabled: document.querySelector<HTMLButtonElement>('[data-testid="open-envelope"]')?.disabled ?? true
      });
      if (shouldReject) return Promise.reject(new DOMException("Playback blocked", "NotAllowedError"));
      return Promise.resolve();
    };
    HTMLMediaElement.prototype.pause = function () {};
  }, rejectPlayback);
}

async function getAudioPlayCalls(page: Page) {
  return page.evaluate(() => (window as unknown as Window & {
    __audioPlayCalls: Array<{
      src: string;
      loop: boolean;
      envelopeClickActive: boolean;
      envelopeButtonDisabled: boolean;
    }>;
  }).__audioPlayCalls);
}

async function activate(locator: Locator, testInfo: TestInfo) {
  if ((testInfo.project.name.startsWith("mobile-") || testInfo.project.name.includes("android"))) {
    await locator.tap({ force: true });
  } else {
    await locator.click({ force: true });
  }
}

async function enterBirthday(page: Page, testInfo: TestInfo) {
  await installAudioMock(page);
  await page.goto("/");
  await expect(page.getByTestId("open-envelope")).toBeVisible();
  await activate(page.getByTestId("open-envelope"), testInfo);
  await expect(page.getByTestId("opening-screen")).toHaveCount(0);
  await expect(page.locator("#birthday")).toBeInViewport();
  await expect.poll(() => page.locator("#birthday").evaluate(element => Math.abs(element.getBoundingClientRect().top))).toBeLessThan(4);
  await expect(page.getByTestId("party-scene")).toHaveClass(/is-visible/);
}

test("opening envelope animates before transitioning to the birthday", async ({ page }, testInfo) => {
  await installAudioMock(page);
  await page.goto("/");
  const envelope = page.getByTestId("envelope-art");
  await expect(envelope).toBeVisible();

  const topBefore = await envelope.evaluate((element) => element.getBoundingClientRect().top);
  await expect.poll(
    () => envelope.evaluate((element, before) => Math.abs(element.getBoundingClientRect().top - before), topBefore),
    { timeout: 2_500, intervals: [100, 160, 220] }
  ).toBeGreaterThan(0.5);

  const flap = page.getByTestId("envelope-flap");
  const flapBefore = await flap.evaluate((element) => getComputedStyle(element).transform);
  await activate(page.getByTestId("open-envelope"), testInfo);
  await expect.poll(() => flap.evaluate((element) => getComputedStyle(element).transform)).not.toBe(flapBefore);
  await expect(page.getByTestId("opening-screen")).toHaveCount(0);
  await expect(page.locator("#birthday")).toBeInViewport();
  await expect.poll(() => page.locator("#birthday").evaluate(element => Math.abs(element.getBoundingClientRect().top))).toBeLessThan(4);
  await expect(page.locator("#memories")).not.toBeInViewport();
});

test("local MP3 starts synchronously with envelope tap and music controls work", async ({ page }, testInfo) => {
  await enterBirthday(page, testInfo);

  const audioResponse = await page.request.get(new URL("/audio/until-i-found-you.mp3", page.url()).toString());
  expect(audioResponse.status()).toBe(200);
  expect(audioResponse.headers()["content-type"]).toContain("audio/mpeg");
  const audioBytes = await audioResponse.body();
  expect(audioBytes.length).toBeGreaterThan(1_000_000);
  expect(Array.from(audioBytes.slice(0, 3))).toEqual([0x49, 0x44, 0x33]);

  const playCalls = await getAudioPlayCalls(page);
  expect(playCalls).toHaveLength(1);
  expect(playCalls[0]).toMatchObject({
    src: "/audio/until-i-found-you.mp3",
    loop: true,
    envelopeClickActive: true,
    envelopeButtonDisabled: false
  });

  const player = page.getByTestId("music-player");
  await expect(player).toBeVisible();
  const expand = page.getByTestId("music-player-toggle");
  await expect(expand).toHaveAttribute("aria-expanded", "false");
  await activate(expand, testInfo);

  await expect(page.getByTestId("music-status")).toHaveText("Playing");
  const playToggle = page.getByTestId("music-play-toggle");
  await expect(playToggle).toHaveAttribute("aria-label", "Pause music");
  await activate(playToggle, testInfo);
  await expect(page.getByTestId("music-status")).toHaveText("Paused");
  await activate(playToggle, testInfo);
  await expect(page.getByTestId("music-status")).toHaveText("Playing");

  const mute = page.getByTestId("music-mute-toggle");
  await activate(mute, testInfo);
  await expect(mute).toHaveAttribute("aria-pressed", "true");
  await activate(mute, testInfo);
  await expect(mute).toHaveAttribute("aria-pressed", "false");

  const volume = page.getByTestId("music-volume");
  // Exercise the native range control through keyboard input so React receives
  // the same events as an accessible user interaction.
  await volume.focus();
  await volume.press("Home");
  for (let step = 0; step < 8; step += 1) {
    await volume.press("ArrowRight");
  }
  await expect(volume).toHaveValue("0.4");
  await expect.poll(() => page.getByTestId("birthday-audio").evaluate((element) => (element as HTMLAudioElement).volume)).toBeCloseTo(0.4, 2);

  await page.locator("#notes").scrollIntoViewIfNeeded();
  await expect(page.getByTestId("music-status")).toHaveText("Playing");
});

test("blocked audio shows a tap-to-play retry without claiming playback", async ({ page }, testInfo) => {
  await installAudioMock(page, true);
  await page.goto("/");
  await activate(page.getByTestId("open-envelope"), testInfo);
  await expect(page.getByTestId("opening-screen")).toHaveCount(0);

  await expect(page.getByTestId("music-player-toggle")).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByTestId("music-retry")).toHaveText("Tap to play our song ♡");
  await expect(page.getByTestId("music-status")).toHaveText("Paused");
  await expect(page.getByTestId("music-play-toggle")).toHaveAttribute("aria-label", "Play music");
});

test("missing MP3 shows the configured Spotify fallback and never claims playback", async ({ page }, testInfo) => {
  await enterBirthday(page, testInfo);
  await page.getByTestId("birthday-audio").evaluate((element) => element.dispatchEvent(new Event("error")));
  await expect(page.getByTestId("music-status")).toHaveText("Paused");

  const fallback = page.getByTestId("music-listen");
  await expect(fallback).toHaveAttribute("href", expectedMusicLink);
  await expect(fallback).toHaveAttribute("target", "_blank");
  await expect(fallback).toContainText("Listen on Spotify ♡");
});

test("Android Chrome keeps audio controls usable at 360px and 390px", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes("android"), "Android viewport and touch checks run in Android Chrome.");
  await page.setViewportSize({ width: 360, height: 800 });
  await enterBirthday(page, testInfo);

  const firstCalls = await getAudioPlayCalls(page);
  expect(firstCalls[0]?.envelopeClickActive).toBe(true);
  expect(firstCalls[0]?.envelopeButtonDisabled).toBe(false);

  for (const width of [360, 390]) {
    await page.setViewportSize({ width, height: 800 });
    const dimensions = await page.evaluate(() => ({
      viewport: window.innerWidth,
      document: document.documentElement.scrollWidth,
      body: document.body.scrollWidth
    }));
    expect(dimensions.document).toBeLessThanOrEqual(width);
    expect(dimensions.body).toBeLessThanOrEqual(width);
    await expect(page.getByTestId("music-player")).toBeVisible();
    const toggle = page.getByTestId("music-player-toggle");
    // The mobile player is stationary so this checks a normal, actionable touch.
    await toggle.tap();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByTestId("music-status")).toHaveText("Playing");
    const box = await page.getByTestId("music-player").boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    // The mobile player is stationary so this checks a normal, actionable touch.
    await toggle.tap();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  }

  await page.getByTestId("music-player-toggle").tap();
  await expect(page.getByTestId("music-status")).toHaveText("Playing");
  await page.locator("#notes").scrollIntoViewIfNeeded();
  await expect(page.getByTestId("music-status")).toHaveText("Playing");
});

test("birthday decorations animate and candles extinguish individually", async ({ page }, testInfo) => {
  await enterBirthday(page, testInfo);

  const balloon = page.locator(".balloon-pink");
  const confetti = page.getByTestId("birthday-confetti");
  const flame = page.locator(".flame").first();
  expect(await balloon.evaluate((element) => getComputedStyle(element).animationName)).toContain("float");
  expect(await confetti.first().evaluate((element) => getComputedStyle(element).animationName)).toContain("confetti-fall");
  expect(await flame.evaluate((element) => getComputedStyle(element).animationName)).toContain("flicker");
  await expect(confetti).toHaveCount(12);

  for (let index = 1; index <= 5; index += 1) {
    const candle = page.getByTestId("candle-" + index);
    await expect(candle).toBeVisible();
    if ((testInfo.project.name.startsWith("mobile-") || testInfo.project.name.includes("android"))) {
      await candle.tap();
    } else {
      await candle.click();
    }
    await expect(candle).toBeDisabled();
    await expect(candle).toHaveAttribute("aria-pressed", "true");
  }
  await expect(page.locator(".wish-message")).toContainText("May this new year bring you gentle days");
});

test("scrapbook cards reveal in view and open a closable lightbox", async ({ page }, testInfo) => {
  await enterBirthday(page, testInfo);
  await page.locator("#memories").scrollIntoViewIfNeeded();

  const cards = page.getByTestId("memory-open");
  if (await cards.count() === 0) {
    await expect(page.locator(".polaroid-grid")).toBeHidden();
    await expect(page.locator(".photo-placeholder")).toHaveCount(0);
    await expect(page.locator("#memories")).not.toContainText("src/config");
  } else {
    const firstCard = page.locator(".polaroid").first();
    await expect(firstCard).toHaveClass(/is-visible/);
    await activate(cards.first(), testInfo);
    await expect(page.getByTestId("photo-lightbox")).toBeVisible();
    await expect(page.getByRole("dialog").locator("img")).toBeVisible();
    await activate(page.getByTestId("photo-lightbox-close"), testInfo);
    await expect(page.getByTestId("photo-lightbox")).toHaveCount(0);
  }
});

test("video memories are rendered with autoplay-safe controls", async ({ page }, testInfo) => {
  await enterBirthday(page, testInfo);
  await page.locator("#video-memories").scrollIntoViewIfNeeded();
  const videos = page.getByTestId("memory-video");
  await expect(videos).toHaveCount(3);
  await expect(page.getByTestId("video-memory-card")).toHaveCount(3);
  const next = page.getByTestId("video-letter-next");
  await expect(page.locator("#memories").getByRole("button", { name: "A letter for you" })).toHaveCount(0);
  await expect(page.locator("#video-memories").getByTestId("video-letter-next")).toHaveCount(1);
  expect(await next.evaluate(element => {
    const card = document.querySelector(".video-memory-card:last-child");
    return Boolean(card && (card.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING));
  })).toBe(true);
  for (const video of await videos.all()) {
    await expect(video).toHaveAttribute("muted", "");
    await expect(video).toHaveAttribute("playsinline", "");
    await expect(video).toHaveJSProperty("loop", true);
    await expect(video).toHaveJSProperty("controls", true);
  }
});

test("letter flap opens and the full personal letter is revealed", async ({ page }, testInfo) => {
  await enterBirthday(page, testInfo);
  await page.locator("#letter").scrollIntoViewIfNeeded();

  const flap = page.getByTestId("letter-flap");
  const before = await flap.evaluate((element) => getComputedStyle(element).transform);
  const letterToggle = page.getByTestId("letter-toggle");
  await letterToggle.evaluate(element => element.scrollIntoView({block: "center", behavior: "instant"}));
  await expect.poll(() => letterToggle.evaluate(element => {
    const r = element.getBoundingClientRect();
    return element.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  })).toBe(true);
  if ((testInfo.project.name.startsWith("mobile-") || testInfo.project.name.includes("android"))) {
    await letterToggle.tap();
  } else {
    await letterToggle.click();
  }
  await expect(page.getByTestId("letter-paper")).toBeVisible();
  await expect(flap).toHaveClass(/letter-flap-open/);
  await expect(page.getByTestId("letter-paper")).toContainText("I know courting you comes with the responsibility");
  await expect(page.getByTestId("letter-paper").locator(".letter-paragraph")).toHaveCount(9);
  await expect(page.getByTestId("letter-paper").locator(".letter-paragraph").last()).toHaveText("Happy birthday once again, Abby. I'm genuinely thankful and blessed that our paths crossed. I'm glad it's you.");
  await expect(page.getByTestId("letter-signature")).toHaveText("Zeddo ♡");
  await expect.poll(() => flap.evaluate((element) => getComputedStyle(element).transform)).not.toBe(before);
  await page.waitForTimeout(1800);
  const paper = page.getByTestId("letter-paper");
  await expect(paper).toBeVisible();
  await expect(paper).toHaveCSS("opacity", "1");
  for (const paragraph of await paper.locator(".letter-paragraph").all()) {
    await paragraph.scrollIntoViewIfNeeded();
    await expect(paragraph).toBeInViewport();
    await expect(paragraph).toHaveCSS("opacity", "1");
    await expect(paragraph).not.toBeEmpty();
    expect(await paragraph.evaluate(el => { const r=el.getBoundingClientRect(); const hit=document.elementFromPoint(r.left+r.width/2,Math.max(1,Math.min(innerHeight-1,r.top+r.height/2))); return hit===el || el.contains(hit); })).toBe(true);
  }
  if (await page.evaluate(() => window.innerWidth <= 760)) {
    await paper.locator(".letter-paragraph").last().scrollIntoViewIfNeeded();
    await expect(page.getByTestId("music-player")).toBeHidden();
    await expect(paper.locator(".letter-paragraph").last()).toHaveCSS("font-size", "18px");
    await page.locator("#notes").evaluate(element => element.scrollIntoView({ block: "start", behavior: "instant" }));
    await expect(page.getByTestId("music-player")).toBeVisible();
  }
  await page.locator("#notes").scrollIntoViewIfNeeded();
  await paper.locator(".letter-dear").scrollIntoViewIfNeeded();
  await expect(paper.locator(".letter-dear")).toBeInViewport();
  await activate(letterToggle, testInfo);
  await expect(letterToggle).toHaveAttribute("aria-expanded", "false");
  await expect(paper).toHaveCount(0);
  await expect(page.locator(".letter-cover")).toBeVisible();
  await expect(flap).not.toHaveClass(/letter-flap-open/);
  await expect(letterToggle).toBeEnabled();
  await activate(letterToggle, testInfo);
  await expect(paper).toBeVisible();
  await expect(paper.locator(".letter-paragraph")).toHaveCount(9);
});

test("message bottle visibly shakes, moves its notes, and reveals a note", async ({ page }, testInfo) => {
  await enterBirthday(page, testInfo);
  await page.locator("#notes").scrollIntoViewIfNeeded();

  const bottle = page.getByTestId("message-bottle");
  const note = page.getByTestId("bottle-note-1");
  await activate(page.getByTestId("shake-bottle"), testInfo);
  await expect(bottle).toHaveAttribute("data-shaking", "true");
  await expect(bottle).toHaveCSS("animation-name", "birthday-bottle-shake");
  await expect.poll(() => bottle.evaluate(element => {
    const transform = getComputedStyle(element).transform;
    if (transform === "none") return false;
    const matrix = new DOMMatrixReadOnly(transform);
    return Math.abs(matrix.b) > 0.025 || Math.abs(matrix.e) > 1;
  }), { timeout: 650, intervals: [30, 50, 80] }).toBe(true);
  await expect(page.getByTestId("note-dialog")).toBeVisible({ timeout: 4_000 });
  await expect(page.getByTestId("note-dialog")).toContainText("a little note for you");
  await activate(page.getByRole("button", { name: "Close ♡" }), testInfo);
  await expect(page.getByTestId("note-dialog")).toHaveCount(0);
  await expect(note).toBeVisible();
});

test("bottle discovers every configured note before repeating and keeps individual selection", async ({ page }, testInfo) => {
  await enterBirthday(page, testInfo);
  await page.locator("#notes").scrollIntoViewIfNeeded();

  const notes = page.locator(".tiny-note-paper");
  const indexButtons = page.locator(".note-index-button");
  const count = page.getByTestId("note-discovery-count");
  await expect(notes).toHaveCount(8);
  await expect(indexButtons).toHaveCount(8);
  await expect(count).toHaveText("0 of 8 notes discovered ♡");

  const individuallySelected = page.getByTestId("bottle-note-4");
  await activate(individuallySelected, testInfo);
  await expect(page.getByRole("dialog").locator("h3")).toHaveText("Birthday rule");
  await expect(count).toHaveText("1 of 8 notes discovered ♡");

  const discovered = new Set(["Birthday rule"]);
  await activate(page.getByRole("button", { name: "Another little note" }), testInfo);
  await expect(page.getByTestId("message-bottle")).toHaveAttribute("data-shaking", "true");
  await expect(page.getByTestId("note-dialog")).toHaveCount(0);
  await expect(page.getByTestId("note-dialog")).toBeVisible();
  const secondTitle = (await page.getByRole("dialog").locator("h3").textContent())?.trim() ?? "";
  expect(secondTitle).not.toBe("");
  expect(discovered.has(secondTitle), "Another little note repeated before all configured notes were discovered").toBe(false);
  discovered.add(secondTitle);
  await expect(count).toHaveText("2 of 8 notes discovered ♡");
  await activate(page.getByRole("button", { name: "Close ♡" }), testInfo);
  await expect(page.getByTestId("note-dialog")).toHaveCount(0);

  for (let total = 3; total <= 8; total += 1) {
    await activate(page.getByTestId("shake-bottle"), testInfo);
    await expect(page.getByTestId("note-dialog")).toBeVisible();
    const title = (await page.getByRole("dialog").locator("h3").textContent())?.trim() ?? "";
    expect(title).not.toBe("");
    expect(discovered.has(title), "note repeated before all configured notes were discovered: " + title).toBe(false);
    discovered.add(title);
    await expect(count).toHaveText(total + " of 8 notes discovered ♡");
    await activate(page.getByRole("button", { name: "Close ♡" }), testInfo);
    await expect(page.getByTestId("note-dialog")).toHaveCount(0);
  }

  await expect(count).toHaveText("8 of 8 notes discovered ♡");
  await activate(page.getByTestId("bottle-note-1"), testInfo);
  await expect(page.getByRole("dialog").locator("h3")).toHaveText("Something I appreciate");
  await expect(count).toHaveText("8 of 8 notes discovered ♡");
  await activate(page.getByRole("button", { name: "Another little note" }), testInfo);
  await expect(page.getByTestId("message-bottle")).toHaveAttribute("data-shaking", "true");
  await expect(page.getByTestId("note-dialog")).toHaveCount(0);
  await expect(page.getByTestId("note-dialog")).toBeVisible();
  await expect(count).toHaveText("8 of 8 notes discovered ♡");
  await activate(page.getByRole("button", { name: "Close ♡" }), testInfo);
  await expect(page.getByTestId("note-dialog")).toHaveCount(0);
  await activate(indexButtons.nth(2), testInfo);
  await expect(indexButtons.nth(2)).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("dialog").locator("h3")).toHaveText("Us, in one sentence");
  await expect(count).toHaveText("8 of 8 notes discovered ♡");
});

test("virtual hug pulses and reveals its message with floating hearts", async ({ page }, testInfo) => {
  await enterBirthday(page, testInfo);
  await page.locator("#hug").scrollIntoViewIfNeeded();
  const heart = page.getByTestId("hug-heart");
  await expect(heart.locator("svg")).toHaveCSS("animation-name", "heartbeat");
  await activate(heart, testInfo);
  await expect(page.getByTestId("hug-message")).toBeVisible();
  await expect(page.getByTestId("hug-particles")).toBeVisible();
  await expect(page.getByTestId("hug-particles").locator(".hug-particle")).toHaveCount(8);
  await expect(heart).toHaveClass(/heart-hugged/);
  await expect(heart.locator("svg")).toHaveCSS("animation-name", "none");
});

test("night sky has animated stars, moon glow, connecting line, and particles", async ({ page }, testInfo) => {
  await enterBirthday(page, testInfo);
  await page.locator("#meeting").scrollIntoViewIfNeeded();

  expect(await page.getByTestId("night-star").first().evaluate((element) => getComputedStyle(element).animationName)).toContain("twinkle");
  expect(await page.getByTestId("moon").evaluate((element) => getComputedStyle(element).animationName)).toContain("moon-glow");
  expect(await page.getByTestId("connected-stars").evaluate((element) => getComputedStyle(element, "::before").animationName)).toContain("star-line-pulse");
  expect(await page.getByTestId("sky-particle").first().evaluate((element) => getComputedStyle(element).animationName)).toContain("sky-drift");
});

test("gift shakes before opening, bursts confetti, and reveals the final message", async ({ page }, testInfo) => {
  await enterBirthday(page, testInfo);
  await page.locator("#final").scrollIntoViewIfNeeded();

  const gift = page.getByTestId("gift-box");
  await activate(gift, testInfo);
  await expect(gift).toHaveClass(/gift-is-shaking/);
  expect(await gift.locator(".gift-box-body").evaluate((element) => getComputedStyle(element).animationName)).toContain("gift-rattle");
  await expect(page.getByTestId("gift-message")).toBeVisible({ timeout: 4_000 });
  await expect(page.getByTestId("gift-confetti").locator(".gift-confetti-piece")).toHaveCount(20);
  await expect(page.getByTestId("gift-message")).toContainText("Happy Birthday, Abby!");
});

test("mobile layouts at 360, 390, and 430 pixels do not overflow horizontally", async ({ page }, testInfo) => {
  test.skip(!(testInfo.project.name.startsWith("mobile-") || testInfo.project.name.includes("android")), "Mobile viewport coverage runs in the touch-enabled project.");

  await page.goto("/");
  for (const width of [360, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    const dimensions = await page.evaluate(() => ({
      viewport: window.innerWidth,
      document: document.documentElement.scrollWidth,
      body: document.body.scrollWidth
    }));
    expect(dimensions.document, "document overflows at " + width + "px").toBeLessThanOrEqual(dimensions.viewport);
    expect(dimensions.body, "body overflows at " + width + "px").toBeLessThanOrEqual(dimensions.viewport);
  }
});

test("reduced-motion mode keeps content and all main interactions usable", async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await enterBirthday(page, testInfo);

  expect(await page.locator(".balloon-pink").evaluate((element) => getComputedStyle(element).animationName)).toBe("none");
  await activate(page.getByTestId("candle-1"), testInfo);
  await expect(page.getByTestId("candle-1")).toBeDisabled();

  await page.locator("#letter").scrollIntoViewIfNeeded();
  await activate(page.getByTestId("letter-toggle"), testInfo);
  await expect(page.getByTestId("letter-paper")).toBeVisible();

  await page.locator("#final").scrollIntoViewIfNeeded();
  await activate(page.getByTestId("gift-box"), testInfo);
  await expect(page.getByTestId("gift-message")).toBeVisible();
});
