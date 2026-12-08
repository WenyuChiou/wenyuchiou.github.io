import conferences from "./data/conferences.json" with { type: "json" };

export function conferenceEntries(language) {
  return conferences.toSorted((left, right) => right.date.localeCompare(left.date)).map((record) => ({
    id: record.id,
    year: record.date.slice(0, 4),
    status: record.format[language],
    title: record.title,
    citation: [record.authors, record.venue[language], record.dates[language]].filter(Boolean).join(" · "),
    links: record.links.map(([en, zh, href]) => ({ label: [en, zh][language], href })),
  }));
}
