import RecipeCard from "./RecipeCard";

const RecipeList = ({
  recipes,
  onToggleFavorite,
  isFavorite,
  onViewDetails,
}) => {
  if (recipes.length === 0) {
    return null;
  }

  return (
    <div className="w-full max-w-7xl mx-auto">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {recipes.map((recipe) => (
          <RecipeCard
            key={recipe.idMeal}
            id={recipe.idMeal}
            name={recipe.strMeal}
            image={recipe.strMealThumb}
            meta={recipe.meta}
            isFavorite={isFavorite(recipe.idMeal)}
            onToggleFavorite={() => onToggleFavorite(recipe)}
            onViewDetails={() => onViewDetails(recipe.idMeal)}
          />
        ))}
      </div>
    </div>
  );
};

export default RecipeList;
