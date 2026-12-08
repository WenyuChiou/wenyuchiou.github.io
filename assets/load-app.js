{
  const version = document.currentScript.dataset.appVersion;
  function loadApp() {
    const script = document.createElement("script");
    script.src = "/assets/app.bundle.js?v=" + version;
    document.head.append(script);
  }

  window.addEventListener("load", () => {
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(loadApp, { timeout: 1200 });
    } else {
      window.setTimeout(loadApp, 0);
    }
  }, { once: true });
}
