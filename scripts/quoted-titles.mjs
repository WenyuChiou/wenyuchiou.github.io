/* A paper's own title and the address of its code are quoted as they are, so the copy checks skip exactly these words.
   Everything the site or a CV says in its own words is still checked. */
const quoted = [
  "Evaluating How Well Large Language Models Reproduce Within-Person Symptom Fluctuations in a Longitudinal Survey",
  "https://github.com/WenyuChiou/typ-longitudinal-llm-reproduction",
];
/* a title in a PDF can continue on the next line, after a space or a hyphen */
const patterns = quoted.map((words) => new RegExp(words
  .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  .replaceAll(" ", "\\s+")
  .replaceAll("-", "-\\s*"), "gu"));

export const withoutQuotedTitles = (text) => patterns.reduce((value, pattern) => value.replace(pattern, ""), text);
