import React from "react";
import { hydrateRoot } from "react-dom/client";
import { App } from "./app.jsx";
import { initPortfolioNavigator, trackPortfolioEvent } from "./navigator.js";
import "./home/client/scroll.js";
import { initWebMcpSiteTools } from "./webmcp.js";
import { initProvenance } from "./features/provenance/loader.js";
import { CV_FILES } from "./documents.js";

document.documentElement.classList.add("js");
const root = document.getElementById("root");

function initProgressiveEnhancement() {
  const revealTargets = [...document.querySelectorAll(".section-head")];
  if (!revealTargets.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  revealTargets.forEach((target, index) => {
    target.classList.add("scroll-reveal");
    target.style.setProperty("--reveal-delay", `${Math.min(index % 3, 2) * 45}ms`);
  });
  document.documentElement.classList.add("motion-ready");
  const reveal = (target) => {
    target.classList.add("is-visible");
    observer?.unobserve(target);
  };
  const observer = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
    entries.forEach((entry) => { if (entry.isIntersecting) reveal(entry.target); });
  }, { threshold: 0.08, rootMargin: "0px 0px -8%" }) : null;
  requestAnimationFrame(() => revealTargets.forEach((target) => {
    const rect = target.getBoundingClientRect();
    if (!observer || (rect.top < window.innerHeight * 0.92 && rect.bottom > 0)) reveal(target);
    else observer.observe(target);
  }));
}

if (root) {
  const page = root.dataset.page || "home";
  if (page === "hire" || page.startsWith("case:")) {
    hydrateRoot(root, <App page={page} locale={root.dataset.locale || "en"} basePath={root.dataset.basePath || "/"} />);
  } else {
    const menu = root.querySelector(".menu-button");
    const navigation = root.querySelector("#primary-navigation");
    const localeLink = root.querySelector(".locale-link");
    if (localeLink && (page === "work" || page === "about")) {
      const counterpart = localeLink.getAttribute("href");
      const syncBookmark = () => {
        const hash = window.location.hash;
        const shared = hash === "#documents-title" || (page === "work" && hash === "#open-source");
        localeLink.setAttribute("href", counterpart + (shared ? hash : ""));
      };
      syncBookmark();
      window.addEventListener("hashchange", syncBookmark);
    }

    // a link to a place on this same page closes the menu it came from
    root.querySelector(".primary-nav")?.addEventListener("click", (event) => {
      if (!event.target.closest("a") || menu?.getAttribute("aria-expanded") !== "true") return;
      menu.click();
    });
    menu?.addEventListener("click", () => {
      const open = navigation?.classList.toggle("is-open") || false;
      menu.setAttribute("aria-expanded", String(open));
      menu.setAttribute("aria-label", open ? menu.dataset.closeLabel : menu.dataset.openLabel);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || menu?.getAttribute("aria-expanded") !== "true") return;
      navigation?.classList.remove("is-open");
      menu.setAttribute("aria-expanded", "false");
      menu.setAttribute("aria-label", menu.dataset.openLabel);
      menu.focus();
    });
  }
  initProgressiveEnhancement();
  initPortfolioNavigator(root);
  requestAnimationFrame(() => requestAnimationFrame(initProvenance));
  void initWebMcpSiteTools().catch(() => {});
  if (page === "hire") trackPortfolioEvent("recruiter_brief_open", root.dataset.locale === "zh-TW" ? "zh-TW" : "en", "hire", "success");
}

document.addEventListener("click", (event) => {
  const link = event.target.closest?.("a[href]");
  if (!link) return;
  const href = link.getAttribute("href") || "";
  const locale = root?.dataset.locale === "zh-TW" ? "zh-TW" : "en";
  const cv = CV_FILES[locale];
  const resumeTarget = locale === "en" ? "resume-en" : "resume-zh";
  let payload;
  if (link.closest(".hero-actions") && href.includes("/hire/")) payload = ["recruiter_brief_open", "hire"];
  else if (link.closest(".hero-work-link") && href === "#selected-work") payload = ["hero_work_click", "home"];
  else if (link.closest(".hire-contact") && href === cv.industry) payload = ["recruiter_resume_download", resumeTarget];
  else if (link.closest(".hire-contact") && href.startsWith("mailto:")) payload = ["recruiter_contact_click", "email"];
  else if (link.closest(".hire-contact") && href.includes("linkedin.com")) payload = ["recruiter_contact_click", "linkedin"];
  else if (href === cv.industry) payload = ["industry_resume_download", resumeTarget];
  else if (href === cv.academic) payload = ["academic_cv_download", resumeTarget];
  else if (href.includes("human-grounded-llm-evaluation")) payload = ["case_open", "human-grounded-llm-evaluation"];
  else if (href.includes("/work/floodabm")) payload = ["case_open", "floodabm"];
  else if (href.includes("/articles/")) payload = ["article_open", "articles"];
  else if (href.startsWith("mailto:")) payload = ["contact_click", "email"];
  else if (href.includes("linkedin.com")) payload = ["contact_click", "linkedin"];
  else if (href.includes("github.com")) payload = ["contact_click", "github"];
  if (payload) trackPortfolioEvent(payload[0], locale, payload[1]);
}, { passive: true });
