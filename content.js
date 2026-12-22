import { EN } from "./content.en.js";
import { ZH_TW } from "./content.zh-TW.js";
import { FEATURE_CONTENT } from "./feature-content.js";
import { EDITORIAL } from "./editorial-content.js";
import { GUIDE_COPY } from "./portfolio-guide-data.js";
import profileLinks from "./data/profile-links.json" with { type: "json" };

function composeContent(base, feature) {
  const editorial = EDITORIAL[base.locale];
  const { articlesNav, ...verifiedFeatures } = feature;
  const nav = base.nav.filter(({ id }) => ["work", "research", "publications", "about", "hire"].includes(id));
  return {
    ...base,
    ...verifiedFeatures,
    nav,
    editorial,
    contact: { ...base.contact, links: Object.values(profileLinks) },
    navigator: { ...base.navigator, ...GUIDE_COPY[base.locale] },
  };
}

export const CONTENT = {
  en: composeContent(EN, FEATURE_CONTENT.en),
  "zh-TW": composeContent(ZH_TW, FEATURE_CONTENT["zh-TW"]),
};

export const PAGE_DEFINITIONS = [
  { id: "home", path: "/" },
  { id: "work", path: "/work/" },
  { id: "case:human-grounded-llm-evaluation", path: "/work/human-grounded-llm-evaluation/" },
  { id: "case:floodabm", path: "/work/floodabm/" },
  { id: "research", path: "/research/" },
  { id: "publications", path: "/publications/" },
  { id: "hire", path: "/hire/" },
  { id: "about", path: "/about/" },
];

export function localizedPath(path, locale) {
  if (locale === "en") return path;
  return path === "/" ? "/zh/" : `/zh${path}`;
}

export function counterpartPath(path, locale) {
  return localizedPath(path, locale === "en" ? "zh-TW" : "en");
}
