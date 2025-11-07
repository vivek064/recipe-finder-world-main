import { useState } from "react";
import { toast } from "sonner";
import { ChefHat, Heart } from "lucide-react";
import SearchBar from "@/components/SearchBar";
import RecipeList from "@/components/RecipeList";
import Loader from "@/components/Loader";
import CategoryFilter from "@/components/CategoryFilter";
import SearchHistory from "@/components/SearchHistory";
import RecipeDetailsModal from "@/components/RecipeDetailsModal";
import { useFavorites } from "@/hooks/useFavorites";
import { useSearchHistory } from "@/hooks/useSearchHistory";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const DEFAULT_FILTERS = {
  region: "any",
  difficulty: "any",
  diet: "any",
  prepTime: "any",
};

const MAX_RECIPES = 24;

const MEAT_KEYWORDS = [
  "beef",
  "pork",
  "chicken",
  "meat",
  "lamb",
  "turkey",
  "fish",
  "salmon",
  "tuna",
  "shrimp",
  "prawn",
  "bacon",
  "ham",
  "veal",
  "duck",
  "anchovy",
];

const ANIMAL_PRODUCT_KEYWORDS = [
  "egg",
  "cheese",
  "milk",
  "butter",
  "cream",
  "yogurt",
  "honey",
];

const GLUTEN_KEYWORDS = [
  "flour",
  "bread",
  "pasta",
  "noodle",
  "wheat",
  "cracker",
  "bun",
  "bagel",
  "tortilla",
  "spaghetti",
  "couscous",
  "breadcrumbs",
  "cake",
];

const normaliseIngredient = (value) => value.trim().toLowerCase();

const sanitiseSearchConfig = (search) => {
  const includeIngredients = Array.isArray(search?.includeIngredients)
    ? Array.from(
        new Set(
          search.includeIngredients.map((item) => normaliseIngredient(item))
        )
      ).filter(Boolean)
    : [];

  const excludeIngredients = Array.isArray(search?.excludeIngredients)
    ? Array.from(
        new Set(
          search.excludeIngredients.map((item) => normaliseIngredient(item))
        )
      ).filter(Boolean)
    : [];

  const filters = {
    ...DEFAULT_FILTERS,
    ...(search?.filters && typeof search.filters === "object"
      ? search.filters
      : {}),
  };

  return {
    includeIngredients,
    excludeIngredients,
    filters,
  };
};

const extractIngredientsFromMeal = (meal) => {
  const ingredients = [];
  for (let i = 1; i <= 20; i++) {
    const ingredient = meal[`strIngredient${i}`];
    if (ingredient && ingredient.trim()) {
      ingredients.push(ingredient.trim().toLowerCase());
    }
  }
  return ingredients;
};

const extractInstructionSteps = (instructions) => {
  if (!instructions) {
    return [];
  }

  return instructions
    .split(/\r?\n+/)
    .flatMap((line) => line.split(/(?<=[.!?])\s+/))
    .map((step) => step.replace(/^\d+\.\s*/, "").trim())
    .filter(Boolean);
};

const estimatePrepStats = (instructions, ingredientCount) => {
  const steps = extractInstructionSteps(instructions);
  const stepCount = steps.length || 1;
  const minutes = Math.min(
    Math.max(stepCount * 7 + ingredientCount * 2, 15),
    180
  );
  return { minutes, stepCount };
};

const determineDifficulty = (ingredientCount, stepCount) => {
  if (ingredientCount <= 6 && stepCount <= 5) {
    return "easy";
  }
  if (ingredientCount <= 12 && stepCount <= 10) {
    return "medium";
  }
  return "hard";
};

const inferDietFlags = (ingredients, tags = "") => {
  const tagList =
    typeof tags === "string" && tags.length > 0
      ? tags.split(",").map((tag) => tag.trim().toLowerCase())
      : [];

  const hasTag = (tag) => tagList.includes(tag);
  const containsKeyword = (keywords) =>
    ingredients.some((ingredient) =>
      keywords.some((keyword) => ingredient.includes(keyword))
    );

  const vegetarian = hasTag("vegetarian") || !containsKeyword(MEAT_KEYWORDS);
  const vegan =
    hasTag("vegan") ||
    (vegetarian && !containsKeyword(ANIMAL_PRODUCT_KEYWORDS));
  const glutenFree = hasTag("gluten-free") || !containsKeyword(GLUTEN_KEYWORDS);

  return {
    vegetarian,
    vegan,
    glutenFree,
  };
};

const matchesPrepTimeFilter = (minutes, filter) => {
  switch (filter) {
    case "under30":
      return minutes <= 30;
    case "30to60":
      return minutes > 30 && minutes <= 60;
    case "over60":
      return minutes > 60;
    default:
      return true;
  }
};

const buildRecipeWithMeta = (meal) => {
  const ingredientsList = extractIngredientsFromMeal(meal);
  const { minutes, stepCount } = estimatePrepStats(
    meal.strInstructions,
    ingredientsList.length
  );

  return {
    ...meal,
    ingredientsList,
    meta: {
      difficulty: determineDifficulty(ingredientsList.length, stepCount),
      prepTimeMinutes: minutes,
      region: meal.strArea || "",
      diet: inferDietFlags(ingredientsList, meal.strTags),
    },
  };
};

const dedupeMealsById = (meals) =>
  Array.from(new Map(meals.map((meal) => [meal.idMeal, meal])).values());

const fetchMealDetails = async (mealId) => {
  try {
    const response = await fetch(
      `https://www.themealdb.com/api/json/v1/1/lookup.php?i=${mealId}`
    );
    if (!response.ok) {
      throw new Error(`Failed to fetch details for meal ${mealId}`);
    }

    const data = await response.json();
    return data.meals?.[0] ?? null;
  } catch (error) {
    console.error("Error fetching meal details:", error);
    return null;
  }
};

const Index = () => {
  const [recipes, setRecipes] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedRecipeId, setSelectedRecipeId] = useState(null);
  const [activeTab, setActiveTab] = useState("search");
  const [lastSearch, setLastSearch] = useState(null);

  const { favorites, toggleFavorite, isFavorite } = useFavorites();
  const { history, addToHistory, clearHistory } = useSearchHistory();

  const searchRecipes = async (rawSearch) => {
    const search = sanitiseSearchConfig(rawSearch);

    if (search.includeIngredients.length === 0) {
      toast.warning("Add at least one ingredient to start searching.");
      return;
    }

    setIsLoading(true);
    setHasSearched(true);
    setSelectedCategory(null);
    setLastSearch(search);

    try {
      const ingredientResponses = await Promise.all(
        search.includeIngredients.map(async (ingredient) => {
          const response = await fetch(
            `https://www.themealdb.com/api/json/v1/1/filter.php?i=${encodeURIComponent(
              ingredient
            )}`
          );

          if (!response.ok) {
            throw new Error(`Failed to fetch recipes for ${ingredient}`);
          }

          const data = await response.json();
          return data.meals || [];
        })
      );

      let matchingMeals =
        ingredientResponses.find((list) => list.length > 0) ?? [];

      ingredientResponses.forEach((list) => {
        const idSet = new Set(list.map((meal) => meal.idMeal));
        matchingMeals = matchingMeals.filter((meal) => idSet.has(meal.idMeal));
      });

      matchingMeals = dedupeMealsById(matchingMeals);

      if (matchingMeals.length === 0) {
        setRecipes([]);
        addToHistory(search);
        toast.info(
          "No recipes matched those ingredients. Try adjusting your search."
        );
        return;
      }

      const limitedMeals = matchingMeals.slice(0, MAX_RECIPES);

      const detailedMeals = (
        await Promise.all(
          limitedMeals.map((meal) => fetchMealDetails(meal.idMeal))
        )
      ).filter(Boolean);

      const filteredMeals = detailedMeals
        .map((meal) => buildRecipeWithMeta(meal))
        .filter((recipe) => {
          if (
            search.excludeIngredients.some((exclude) =>
              recipe.ingredientsList.some((ingredient) =>
                ingredient.includes(exclude)
              )
            )
          ) {
            return false;
          }

          if (search.filters.region !== "any") {
            const recipeRegion = (recipe.meta.region || "").toLowerCase();
            const targetRegion = search.filters.region.toLowerCase();
            if (recipeRegion !== targetRegion) {
              return false;
            }
          }

          if (
            search.filters.difficulty !== "any" &&
            recipe.meta.difficulty !== search.filters.difficulty
          ) {
            return false;
          }

          if (
            search.filters.prepTime !== "any" &&
            !matchesPrepTimeFilter(
              recipe.meta.prepTimeMinutes,
              search.filters.prepTime
            )
          ) {
            return false;
          }

          if (search.filters.diet !== "any") {
            if (
              search.filters.diet === "vegetarian" &&
              !recipe.meta.diet.vegetarian
            ) {
              return false;
            }
            if (search.filters.diet === "vegan" && !recipe.meta.diet.vegan) {
              return false;
            }
            if (
              search.filters.diet === "gluten-free" &&
              !recipe.meta.diet.glutenFree
            ) {
              return false;
            }
          }

          return true;
        });

      setRecipes(filteredMeals);
      addToHistory(search);

      if (filteredMeals.length > 0) {
        toast.success(
          `Found ${filteredMeals.length} recipes that match your filters!`
        );
      } else {
        toast.info(
          "Recipes were found, but filters removed them all. Try relaxing a filter."
        );
      }
    } catch (error) {
      console.error("Error fetching recipes:", error);
      toast.error("Failed to fetch recipes. Please try again.");
      setRecipes([]);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchByCategory = async (category) => {
    if (!category) {
      setRecipes([]);
      setHasSearched(false);
      return;
    }

    setIsLoading(true);
    setHasSearched(true);
    setSelectedCategory(category);

    try {
      const response = await fetch(
        `https://www.themealdb.com/api/json/v1/1/filter.php?c=${encodeURIComponent(
          category
        )}`
      );

      if (!response.ok) {
        throw new Error("Failed to fetch recipes");
      }

      const data = await response.json();

      if (data.meals) {
        setRecipes(data.meals);
        toast.success(`Found ${data.meals.length} ${category} recipes!`);
      } else {
        setRecipes([]);
        toast.info(`No recipes found in ${category} category.`);
      }
    } catch (error) {
      console.error("Error fetching recipes:", error);
      toast.error("Failed to fetch recipes. Please try again.");
      setRecipes([]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-center gap-3">
            <img src="/logo.svg" alt="RecipeWorld logo" className="h-10 w-10" />
            <div className="text-center">
              <h1 className="text-3xl md:text-4xl font-bold text-foreground">
                RecipeWorld
              </h1>
              <p className="text-sm md:text-base text-muted-foreground mt-1">
                Find tasty recipes with any ingredient!
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 md:py-12">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full max-w-md mx-auto grid-cols-2 mb-8">
            <TabsTrigger value="search">Search Recipes</TabsTrigger>
            <TabsTrigger value="favorites" className="flex items-center gap-2">
              <Heart className="h-4 w-4" />
              Favorites ({favorites.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="search" className="space-y-8">
            {/* Search Section */}
            <div className="space-y-4">
              <SearchBar
                onSearch={searchRecipes}
                isLoading={isLoading}
                initialSearch={lastSearch}
              />
              <SearchHistory
                history={history}
                onHistoryClick={searchRecipes}
                onClearHistory={clearHistory}
              />
            </div>

            {/* Category Filter */}
            <CategoryFilter
              selectedCategory={selectedCategory}
              onCategorySelect={fetchByCategory}
            />

            {/* Results Section */}
            <div>
              {isLoading ? (
                <Loader />
              ) : hasSearched && recipes.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-lg text-muted-foreground">
                    No recipes found for that{" "}
                    {selectedCategory ? "category" : "ingredient"}.
                  </p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Try searching for something else!
                  </p>
                </div>
              ) : recipes.length > 0 ? (
                <RecipeList
                  recipes={recipes}
                  onToggleFavorite={toggleFavorite}
                  isFavorite={isFavorite}
                  onViewDetails={setSelectedRecipeId}
                />
              ) : null}
            </div>
          </TabsContent>

          <TabsContent value="favorites">
            {favorites.length === 0 ? (
              <div className="text-center py-12">
                <Heart className="h-16 w-16 mx-auto text-muted-foreground/50 mb-4" />
                <p className="text-lg text-muted-foreground">
                  No favorite recipes yet!
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  Start adding recipes to your favorites by clicking the heart
                  icon.
                </p>
                <Button
                  variant="outline"
                  className="mt-6"
                  onClick={() => setActiveTab("search")}
                >
                  Browse Recipes
                </Button>
              </div>
            ) : (
              <RecipeList
                recipes={favorites}
                onToggleFavorite={toggleFavorite}
                isFavorite={isFavorite}
                onViewDetails={setSelectedRecipeId}
              />
            )}
          </TabsContent>
        </Tabs>
      </main>

      {/* Recipe Details Modal */}
      <RecipeDetailsModal
        recipeId={selectedRecipeId}
        onClose={() => setSelectedRecipeId(null)}
      />
    </div>
  );
};

export default Index;
