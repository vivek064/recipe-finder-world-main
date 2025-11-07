import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const DEFAULT_FILTERS = {
  region: "any",
  difficulty: "any",
  diet: "any",
  prepTime: "any",
};

const parseList = (value) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const SearchBar = ({ onSearch, isLoading, initialSearch }) => {
  const [includeInput, setIncludeInput] = useState("");
  const [excludeInput, setExcludeInput] = useState("");
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [regions, setRegions] = useState([]);

  useEffect(() => {
    let isActive = true;

    const fetchRegions = async () => {
      try {
        const response = await fetch(
          "https://www.themealdb.com/api/json/v1/1/list.php?a=list"
        );
        const data = await response.json();
        if (!isActive) return;

        const areas = Array.from(
          new Set(
            (data.meals || []).map((area) => area.strArea).filter(Boolean)
          )
        ).sort((a, b) => a.localeCompare(b));

        setRegions(areas);
      } catch (error) {
        console.error("Error fetching regions:", error);
      }
    };

    fetchRegions();

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    if (!initialSearch) {
      return;
    }

    setIncludeInput(initialSearch.includeIngredients.join(", "));
    setExcludeInput(initialSearch.excludeIngredients.join(", "));
    setFilters({ ...DEFAULT_FILTERS, ...initialSearch.filters });
  }, [initialSearch]);

  const includeIngredients = useMemo(
    () => parseList(includeInput),
    [includeInput]
  );

  const excludeIngredients = useMemo(
    () => parseList(excludeInput),
    [excludeInput]
  );

  const handleSearch = () => {
    if (includeIngredients.length === 0) {
      return;
    }

    onSearch({
      includeIngredients,
      excludeIngredients,
      filters,
    });
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSearch();
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto bg-card/80 border border-border/60 rounded-xl shadow-sm p-6 space-y-6">
      <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
        <div className="space-y-2">
          <Label htmlFor="include-ingredients" className="text-sm font-medium">
            Include ingredients
          </Label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              id="include-ingredients"
              type="text"
              placeholder="Comma separated, e.g., chicken, garlic"
              value={includeInput}
              onChange={(e) => setIncludeInput(e.target.value)}
              onKeyDown={handleKeyPress}
              className="pl-10 h-12 text-base border-2 focus-visible:ring-primary"
              disabled={isLoading}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Recipes must contain every ingredient you list.
          </p>
        </div>
        <Button
          onClick={handleSearch}
          disabled={isLoading || includeIngredients.length === 0}
          className="h-12 px-8 font-semibold w-full sm:w-auto"
          size="lg"
        >
          {isLoading ? "Searching..." : "Search Recipes"}
        </Button>
      </div>

      <div className="space-y-2">
        <Label htmlFor="exclude-ingredients" className="text-sm font-medium">
          Exclude ingredients
        </Label>
        <Input
          id="exclude-ingredients"
          type="text"
          placeholder="Comma separated, e.g., peanuts, dairy"
          value={excludeInput}
          onChange={(e) => setExcludeInput(e.target.value)}
          onKeyDown={handleKeyPress}
          className="h-12 text-base border-2 focus-visible:ring-primary"
          disabled={isLoading}
        />
        <p className="text-xs text-muted-foreground">
          Any recipe containing these will be skipped.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="space-y-2">
          <Label className="text-sm font-medium">Region</Label>
          <Select
            value={filters.region}
            onValueChange={(value) =>
              setFilters((prev) => ({ ...prev, region: value }))
            }
            disabled={isLoading}
          >
            <SelectTrigger className="h-12">
              <SelectValue placeholder="Any region" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="any">Any region</SelectItem>
              {regions.map((region) => (
                <SelectItem key={region} value={region}>
                  {region}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label className="text-sm font-medium">Difficulty</Label>
          <Select
            value={filters.difficulty}
            onValueChange={(value) =>
              setFilters((prev) => ({ ...prev, difficulty: value }))
            }
            disabled={isLoading}
          >
            <SelectTrigger className="h-12">
              <SelectValue placeholder="Any difficulty" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="any">Any difficulty</SelectItem>
              <SelectItem value="easy">Easy</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="hard">Hard</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label className="text-sm font-medium">Diet</Label>
          <Select
            value={filters.diet}
            onValueChange={(value) =>
              setFilters((prev) => ({ ...prev, diet: value }))
            }
            disabled={isLoading}
          >
            <SelectTrigger className="h-12">
              <SelectValue placeholder="Any diet" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="any">Any diet</SelectItem>
              <SelectItem value="vegetarian">Vegetarian</SelectItem>
              <SelectItem value="vegan">Vegan</SelectItem>
              <SelectItem value="gluten-free">Gluten-free</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label className="text-sm font-medium">Prep time</Label>
          <Select
            value={filters.prepTime}
            onValueChange={(value) =>
              setFilters((prev) => ({ ...prev, prepTime: value }))
            }
            disabled={isLoading}
          >
            <SelectTrigger className="h-12">
              <SelectValue placeholder="Any prep time" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="any">Any prep time</SelectItem>
              <SelectItem value="under30">Under 30 min</SelectItem>
              <SelectItem value="30to60">30 - 60 min</SelectItem>
              <SelectItem value="over60">Over 60 min</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
};

export default SearchBar;
