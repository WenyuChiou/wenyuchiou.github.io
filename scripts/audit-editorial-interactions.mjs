import assert from "node:assert/strict";
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

export async function auditEditorialInteractions(browser, origin) {
  const context = await browser.createBrowserContext();
  try {
  for (const locale of ["", "/zh"]) {
    for (const width of [360, 390, 768, 1440]) for (const reduced of [false, true]) {
      const page = await context.newPage();
      try {
        await page.setViewport({ width, height: 900, deviceScaleFactor: 1 });
        await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: reduced ? "reduce" : "no-preference" }]);
        await page.goto(origin + locale + "/work/floodabm/", { waitUntil: "load" });
        await page.$eval("[data-provenance-signature]", node => node.scrollIntoView({ block: "center", behavior: "instant" }));
        await page.waitForFunction(() => document.querySelector(".provenance-workbench")?.dataset.ready === "true");
        const signature = await page.$("[data-provenance-signature]");
        const first = await sharp(await signature.screenshot()).raw().toBuffer();
        await new Promise(resolve => setTimeout(resolve, 450));
        const second = await sharp(await signature.screenshot()).raw().toBuffer();
        if (!reduced && width === 1440) assert(!first.equals(second), "visible signature animates");
        if (reduced) {
          const motion = await page.$$eval("[data-provenance-signature] .pv-motion", nodes => nodes.every(node => getComputedStyle(node).animationName === "none"));
          assert(motion, "reduced motion disables all signature loops");
        }
        await page.click('[data-observatory-view="governance"]');
        assert.equal(await page.$eval('[data-provenance-stage][aria-current="step"]', node => node.dataset.provenanceStage), "4");
        assert.equal(await page.$eval(".provenance-workbench", node => node.dataset.lens), "governance");
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
        if (!reduced && width === 1440) {
          await page.click("[data-scene-play]");
          await page.$eval("[data-provenance-signature]", node => node.scrollIntoView({ block: "center", behavior: "instant" }));
          await page.evaluate(() => document.fonts.ready);
          await page.waitForFunction(() => {
            const scene = document.querySelector('[data-provenance-signature]');
            return scene?.dataset.motion === 'paused' && scene.getAnimations({ subtree: true }).every(animation => animation.playState === 'paused');
          });
          await new Promise(resolve => setTimeout(resolve, 320));
          const artworks = await page.$$("[data-provenance-signature] svg");
          assert.equal(artworks.length, 3, 'all three animated artifacts are covered');
          const animationTimes = () => page.$eval('[data-provenance-signature]', node => node.getAnimations({ subtree: true }).map(animation => {
            const style = getComputedStyle(animation.effect.target);
            return { name: animation.animationName, state: animation.playState, time: animation.currentTime, transform: style.transform, opacity: style.opacity, dashOffset: style.strokeDashoffset };
          }));
          const pausedTimes = await animationTimes();
          // Crop actors from one viewport frame instead of separate CDP clip captures.
          const pausedViewport = await page.screenshot({ captureBeyondViewport: false });
          const size = await sharp(pausedViewport).metadata();
          assert.deepEqual([size.width, size.height], [width, 900], 'capture uses fixed device-pixel dimensions');
          const frames = [];
          for (const artwork of artworks) {
            const box = await artwork.boundingBox();
            const left = Math.floor(box.x), top = Math.floor(box.y);
            const clip = { left, top, width: Math.ceil(box.x + box.width) - left, height: Math.ceil(box.y + box.height) - top };
            assert(left >= 0 && top >= 0 && left + clip.width <= width && top + clip.height <= 900, 'the complete actor is visible');
            const image = await sharp(pausedViewport).extract(clip).png().toBuffer();
            frames.push({ clip, image, pixels: await sharp(image).raw().toBuffer() });
          }
          await new Promise(resolve => setTimeout(resolve, 450));
          const laterViewport = await page.screenshot({ captureBeyondViewport: false });
          assert.equal(await page.$eval('[data-provenance-signature]', node => node.dataset.motion), 'paused');
          assert(await page.$eval('[data-provenance-signature]', node => node.getAnimations({ subtree: true }).every(animation => animation.playState === 'paused')));
          assert.deepEqual(await animationTimes(), pausedTimes, `${locale || 'en'}: paused animation timelines and drawing styles stay fixed`);
          for (const [index, frame] of frames.entries()) {
            const laterImage = await sharp(laterViewport).extract(frame.clip).png().toBuffer();
            const later = await sharp(laterImage).raw().toBuffer();
            // Compare artwork, not font rasterization or fractional selected borders.
            const frozen = frame.pixels.length === later.length && frame.pixels.every((value, pixel) => Math.abs(value - later[pixel]) <= 1);
            if (!frozen) {
              const directory = path.resolve('outputs', 'browser-audit', 'pause-failure');
              fs.mkdirSync(directory, { recursive: true });
              const name = `${locale ? 'zh' : 'en'}-${index}-${Date.now()}`;
              fs.writeFileSync(path.join(directory, `${name}-before.png`), frame.image);
              fs.writeFileSync(path.join(directory, `${name}-after.png`), laterImage);
              const maximumDelta = frame.pixels.reduce((max, value, pixel) => Math.max(max, Math.abs(value - later[pixel])), 0);
              console.error('Pause failure:', { directory, name, maximumDelta, clip: frame.clip });
            }
            assert(frozen, `${locale || 'en'}: paused artwork ${index} remains unchanged`);
          }
          await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
          await page.$eval("[data-provenance-signature]", node => node.scrollIntoView({ block: "center", behavior: "instant" }));
          assert.equal(await page.$eval("[data-scene-play]", node => node.getAttribute("aria-pressed")), "true", "scroll does not undo manual pause");
        }
      } finally { await page.close(); }
    }
    const page = await context.newPage();
    try {
      await page.setViewport({ width: 1440, height: 1000 });
      await page.goto(origin + locale + "/about/", { waitUntil: "load" });
      for (const width of [1440, 390]) {
        await page.setViewport({ width, height: 1000 });
        const path = await page.$$eval("[data-path]", nodes => nodes.map(node => ({ key: node.dataset.path, visible: node.getClientRects().length > 0, points: node.querySelectorAll("ul li").length })));
        assert.deepEqual(path.map(item => item.key), ["caws", "ra", "ncdr", "sinica", "phd", "ms", "bs"], "every position and degree is listed, newest first");
        assert(path.every(item => item.visible && item.points > 0), "every entry shows its details without a click");
      }
    } finally { await page.close(); }
  }
  console.log("editorial-interactions: 32 observatory locale/viewport/motion states (case page, single light theme) and the full bilingual experience list passed");
  } finally { await context.close(); }
}
