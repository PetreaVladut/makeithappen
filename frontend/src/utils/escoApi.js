import axios from "axios";

const ESCO_API_BASE_URL = (import.meta.env.VITE_ESCO_API_BASE_URL || "https://ec.europa.eu/esco/api").replace(/\/+$/, "");

const escoApiClient = axios.create({
  baseURL: ESCO_API_BASE_URL,
  timeout: 10000,
});

function normalizeEscoSearchResults(data) {
  const results = Array.isArray(data?.results)
    ? data.results
    : Array.isArray(data?._embedded?.results)
    ? data._embedded.results
    : [];

  return results
    .filter((item) => item?.uri)
    .map((item) => {
      const label =
        item?.prefLabel ||
        item?.title ||
        item?.preferredLabel?.en ||
        item?.preferredLabel ||
        item?.label ||
        item?.name ||
        "";

      return { uri: item.uri, label };
    })
    .filter((item) => item.label)
    .slice(0, 10);
}

export async function searchEscoSkills({ text, language = "en", signal }) {
  const response = await escoApiClient.get("/search", {
    params: {
      text,
      language,
      type: "skill",
      full: false,
    },
    signal,
  });

  return normalizeEscoSearchResults(response.data);
}

export { ESCO_API_BASE_URL };
