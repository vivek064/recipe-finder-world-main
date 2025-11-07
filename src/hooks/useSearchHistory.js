import { useState, useEffect } from "react";

const HISTORY_KEY = "recipeworld_search_history";
const MAX_HISTORY = 5;

const DEFAULT_FILTERS = {
  region: "any",
  difficulty: "any",
  diet: "any",
  prepTime: "any",
};

const normaliseSearchConfig = (search) => {
  if (!search || typeof search !== "object") {
    return null;
  }

  const includeIngredients = Array.isArray(search.includeIngredients)
    ? search.includeIngredients.filter(Boolean)
    : [];
  const excludeIngredients = Array.isArray(search.excludeIngredients)
    ? search.excludeIngredients.filter(Boolean)
    : [];
  const filters = {
    ...DEFAULT_FILTERS,
    ...(search.filters && typeof search.filters === "object"
      ? search.filters
      : {}),
  };

  return {
    includeIngredients,
    excludeIngredients,
    filters,
  };
};

const getSearchKey = (search) => {
  const safe = normaliseSearchConfig(search);
  if (!safe) {
    return null;
  }

  return JSON.stringify({
    includeIngredients: safe.includeIngredients.map((item) =>
      item.toLowerCase()
    ),
    excludeIngredients: safe.excludeIngredients.map((item) =>
      item.toLowerCase()
    ),
    filters: safe.filters,
  });
};

export const useSearchHistory = () => {
  const [history, setHistory] = useState([]);

  useEffect(() => {
    const stored = localStorage.getItem(HISTORY_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          const validHistory = parsed
            .map((item) => normaliseSearchConfig(item))
            .filter(Boolean)
            .slice(0, MAX_HISTORY);
          setHistory(validHistory);
        }
      } catch (error) {
        console.error("Error loading search history:", error);
      }
    }
  }, []);

  const addToHistory = (search) => {
    const normalised = normaliseSearchConfig(search);
    if (!normalised || normalised.includeIngredients.length === 0) {
      return;
    }

    const searchKey = getSearchKey(normalised);
    const newHistory = [
      normalised,
      ...history.filter((item) => getSearchKey(item) !== searchKey),
    ].slice(0, MAX_HISTORY);

    setHistory(newHistory);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(newHistory));
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem(HISTORY_KEY);
  };

  return {
    history,
    addToHistory,
    clearHistory,
  };
};
