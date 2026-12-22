import records from "./data/research-works.json" with { type: "json" };

export function workEntries(category, language) {
  return records.filter((record) => record.category === category).map((record) => ({
    id: record.id,
    year: record.year === "Current" ? ["Current", "進行中"][language] : record.year,
    status: record.status[language],
    title: language === 1 && record.titleZh ? record.titleZh : record.title,
    summary: record.summary?.[language],
    citation: record.citation,
    links: record.links.map(({ href, label, kind }) => ({ href, label: label[language], kind })),
  }));
}
