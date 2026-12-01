export function containsSearchPhrase(text: string, searchPhrase: string): boolean {
  return normalize(searchPhrase) !== "" && normalize(text).includes(normalize(searchPhrase));
}

function normalize(text: string): string {
  return text
    .normalize("NFKD")
    .toLowerCase()
    .replace(/\p{M}/gu, "")
    .replace(/\s+/gu, " ")
    .trim();
}
