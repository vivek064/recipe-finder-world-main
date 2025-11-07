import { History } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const capitalise = (value) => value.charAt(0).toUpperCase() + value.slice(1);

const prepTimeLabelMap = {
  under30: "< 30 min",
  "30to60": "30-60 min",
  over60: "> 60 min",
};

const getSearchKey = (search) =>
  JSON.stringify({
    includeIngredients: search.includeIngredients,
    excludeIngredients: search.excludeIngredients,
    filters: search.filters,
  });

const formatSearchSummary = (search) => {
  const include = search.includeIngredients.join(" + ");
  const segments = [];

  if (search.excludeIngredients.length > 0) {
    segments.push(`- ${search.excludeIngredients.join(", ")}`);
  }

  if (search.filters.region && search.filters.region !== "any") {
    segments.push(search.filters.region);
  }

  if (search.filters.difficulty && search.filters.difficulty !== "any") {
    segments.push(`${capitalise(search.filters.difficulty)} diff.`);
  }

  if (search.filters.prepTime && search.filters.prepTime !== "any") {
    segments.push(prepTimeLabelMap[search.filters.prepTime]);
  }

  if (search.filters.diet && search.filters.diet !== "any") {
    segments.push(capitalise(search.filters.diet));
  }

  return [include || "Any ingredients", ...segments].join(" | ");
};

const SearchHistory = ({ history, onHistoryClick, onClearHistory }) => {
  if (history.length === 0) {
    return null;
  }

  return (
    <div className="w-full max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <History className="h-4 w-4" />
          <span className="font-medium">Recent searches</span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onClearHistory}
          className="h-auto py-1 px-2 text-xs"
        >
          Clear
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        {history.map((search, index) => (
          <Badge
            key={`${getSearchKey(search)}-${index}`}
            variant="secondary"
            className="cursor-pointer transition-all hover:scale-105"
            onClick={() =>
              onHistoryClick({
                includeIngredients: [...search.includeIngredients],
                excludeIngredients: [...search.excludeIngredients],
                filters: { ...search.filters },
              })
            }
          >
            {formatSearchSummary(search)}
          </Badge>
        ))}
      </div>
    </div>
  );
};

export default SearchHistory;
