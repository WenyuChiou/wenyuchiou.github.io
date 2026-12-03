import conferences from "./data/conferences.json" with { type: "json" };

export function conferenceEntries(group, language) {
  return conferences.filter((record) => record.group === group).map((record) => ({
    year: record.date.slice(0, 4),
    status: record.format[language],
    title: record.title,
    citation: [record.authors, record.venue[language], record.dates[language]].filter(Boolean).join(" · "),
    links: record.links.map(([en, zh, href]) => ({ label: [en, zh][language], href })),
  }));
}
