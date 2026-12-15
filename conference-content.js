import conferences from "./data/conferences.json" with { type: "json" };

export function conferenceEntries(language, groups = ["talks", "posters"]) {
  const records = conferences.filter(({ group }) => groups.includes(group));
  return records.toSorted((left, right) => right.date.localeCompare(left.date)).map((record) => ({
    id: record.id,
    year: record.date.slice(0, 4),
    status: record.format[language],
    title: record.title,
    summary: record.summary?.[language],
    citation: [record.authors, record.venue[language], record.dates[language]].filter(Boolean).join(" · "),
    links: record.links.map(([en, zh, href]) => ({ label: [en, zh][language], href })),
  }));
}
