import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import Loader from "./Loader";

const RecipeDetailsModal = ({ recipeId, onClose }) => {
  const [recipe, setRecipe] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (recipeId) {
      fetchRecipeDetails(recipeId);
    }
  }, [recipeId]);

  const fetchRecipeDetails = async (id) => {
    setIsLoading(true);
    try {
      const response = await fetch(
        `https://www.themealdb.com/api/json/v1/1/lookup.php?i=${id}`
      );
      const data = await response.json();

      if (data.meals && data.meals[0]) {
        const meal = data.meals[0];
        const ingredients = [];

        // Extract ingredients and measures
        for (let i = 1; i <= 20; i++) {
          const ingredient = meal[`strIngredient${i}`];
          const measure = meal[`strMeasure${i}`];
          if (ingredient && ingredient.trim()) {
            ingredients.push({ ingredient, measure });
          }
        }

        setRecipe({
          idMeal: meal.idMeal,
          strMeal: meal.strMeal,
          strCategory: meal.strCategory,
          strArea: meal.strArea,
          strInstructions: meal.strInstructions,
          strMealThumb: meal.strMealThumb,
          strYoutube: meal.strYoutube,
          ingredients,
        });
      }
    } catch (error) {
      console.error("Error fetching recipe details:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={!!recipeId} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh]">
        {isLoading ? (
          <div className="py-8">
            <Loader />
          </div>
        ) : recipe ? (
          <>
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold pr-8">
                {recipe.strMeal}
              </DialogTitle>
            </DialogHeader>
            <ScrollArea className="max-h-[70vh]">
              <div className="space-y-6">
                {/* Image */}
                <div className="aspect-video w-full overflow-hidden rounded-lg">
                  <img
                    src={recipe.strMealThumb}
                    alt={recipe.strMeal}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Meta Info */}
                <div className="flex gap-4 text-sm">
                  <span className="px-3 py-1 bg-primary/10 text-primary rounded-full font-medium">
                    {recipe.strCategory}
                  </span>
                  <span className="px-3 py-1 bg-secondary/10 text-secondary rounded-full font-medium">
                    {recipe.strArea}
                  </span>
                </div>

                {/* Ingredients */}
                <div>
                  <h3 className="text-lg font-semibold mb-3">Ingredients</h3>
                  <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {recipe.ingredients.map((item, index) => (
                      <li
                        key={index}
                        className="flex items-center gap-2 text-sm bg-muted/50 p-2 rounded"
                      >
                        <span className="w-2 h-2 bg-primary rounded-full" />
                        <span className="font-medium">{item.ingredient}</span>
                        {item.measure && (
                          <span className="text-muted-foreground">
                            - {item.measure}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Instructions */}
                <div>
                  <h3 className="text-lg font-semibold mb-3">Instructions</h3>
                  <p className="text-sm leading-relaxed whitespace-pre-line text-foreground/90">
                    {recipe.strInstructions}
                  </p>
                </div>

                {/* YouTube Link */}
                {recipe.strYoutube && (
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => window.open(recipe.strYoutube, "_blank")}
                  >
                    Watch Video Tutorial
                    <ExternalLink className="ml-2 h-4 w-4" />
                  </Button>
                )}
              </div>
            </ScrollArea>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
};

export default RecipeDetailsModal;
