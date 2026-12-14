import assert from "node:assert/strict";
import test from "node:test";
import {
  INSTALL_DISMISS_COOLDOWN_MS,
  detectIOSDevice,
  getInstallPlatform,
  isInstallDismissed,
  matchesStandaloneDisplayMode,
} from "./pwa";

const IPHONE_SAFARI_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1";

const IPAD_SAFARI_UA =
  "Mozilla/5.0 (iPad; CPU OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1";

// iPadOS 13+ desktop-class browsing reports itself as a Mac.
const IPADOS_DESKTOP_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15";

const ANDROID_CHROME_UA =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36";

test("detects iPhone Safari as manually installable", () => {
  const info = detectIOSDevice({
    userAgent: IPHONE_SAFARI_UA,
    platform: "iPhone",
    maxTouchPoints: 5,
  });

  assert.equal(info.isIOS, true);
  assert.equal(info.isIPad, false);
  assert.equal(info.isIOSSafari, true);
});

test("detects iPad Safari as manually installable", () => {
  const info = detectIOSDevice({
    userAgent: IPAD_SAFARI_UA,
    platform: "iPad",
    maxTouchPoints: 5,
  });

  assert.equal(info.isIOS, true);
  assert.equal(info.isIPad, true);
  assert.equal(info.isIOSSafari, true);
});

test("detects iPadOS desktop user agents using touch points", () => {
  const info = detectIOSDevice({
    userAgent: IPADOS_DESKTOP_UA,
    platform: "MacIntel",
    maxTouchPoints: 5,
  });

  assert.equal(info.isIOS, true);
  assert.equal(info.isIPad, true);
  assert.equal(info.isIOSSafari, true);
});

test("does not treat a real Mac as iPadOS", () => {
  const info = detectIOSDevice({
    userAgent: IPADOS_DESKTOP_UA,
    platform: "MacIntel",
    maxTouchPoints: 0,
  });

  assert.equal(info.isIOS, false);
  assert.equal(info.isIOSSafari, false);
});

test("excludes non-Safari iOS browsers from manual installation", () => {
  const chromeIOS =
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/122.0.6261.69 Mobile/15E148 Safari/604.1";

  const info = detectIOSDevice({
    userAgent: chromeIOS,
    platform: "iPhone",
    maxTouchPoints: 5,
  });

  assert.equal(info.isIOS, true);
  assert.equal(info.isIOSSafari, false);
});

test("excludes in-app iOS web views", () => {
  const facebookIOS =
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/450.0.0.0]";

  const info = detectIOSDevice({
    userAgent: facebookIOS,
    platform: "iPhone",
    maxTouchPoints: 5,
  });

  assert.equal(info.isIOS, true);
  assert.equal(info.isIOSSafari, false);
});

test("does not detect Android as iOS", () => {
  const info = detectIOSDevice({
    userAgent: ANDROID_CHROME_UA,
    platform: "Linux armv8l",
    maxTouchPoints: 5,
  });

  assert.deepEqual(info, {
    isIOS: false,
    isIPad: false,
    isIOSSafari: false,
  });
});

test("resolves install platform from prompt and iOS support", () => {
  assert.equal(
    getInstallPlatform(
      { isIOS: false, isIPad: false, isIOSSafari: false },
      true,
    ),
    "chromium",
  );
  assert.equal(
    getInstallPlatform(
      { isIOS: true, isIPad: false, isIOSSafari: true },
      false,
    ),
    "ios-safari",
  );
  assert.equal(
    getInstallPlatform(
      { isIOS: false, isIPad: false, isIOSSafari: false },
      false,
    ),
    "unsupported",
  );
});

test("reads standalone display modes safely", () => {
  assert.equal(matchesStandaloneDisplayMode(undefined), false);
  assert.equal(
    matchesStandaloneDisplayMode((query) => ({
      matches: query === "(display-mode: standalone)",
    })),
    true,
  );
  assert.equal(
    matchesStandaloneDisplayMode(() => {
      throw new Error("matchMedia unavailable");
    }),
    false,
  );
});

test("dismissal cooldown expires after the configured window", () => {
  const now = Date.now();

  assert.equal(isInstallDismissed(null, now), false);
  assert.equal(isInstallDismissed(now - 1000, now), true);
  assert.equal(
    isInstallDismissed(now - INSTALL_DISMISS_COOLDOWN_MS, now),
    false,
  );
  assert.equal(isInstallDismissed(now - INSTALL_DISMISS_COOLDOWN_MS - 1, now), false);
});
