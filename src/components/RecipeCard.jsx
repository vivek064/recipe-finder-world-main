import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const RecipeCard = ({
  id,
  name,
  image,
  isFavorite,
  onToggleFavorite,
  onViewDetails,
  meta,
}) => {
  const difficultyLabels = {
    easy: "Easy",
    medium: "Medium",
    hard: "Hard",
  };

  const prepTimeLabel = meta?.prepTimeMinutes
    ? `~${Math.max(5, Math.round(meta.prepTimeMinutes / 5) * 5)} min`
    : null;

  const dietBadges = [];
  if (meta?.diet?.vegan) {
    dietBadges.push("Vegan");
  } else if (meta?.diet?.vegetarian) {
    dietBadges.push("Vegetarian");
  }
  if (meta?.diet?.glutenFree) {
    dietBadges.push("Gluten-free");
  }

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-all duration-300 hover:-translate-y-1 border-border/50 relative group">
      {/* Favorite Button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onToggleFavorite();
        }}
        className="absolute top-3 right-3 z-10 p-2 rounded-full bg-card/80 backdrop-blur-sm hover:bg-card transition-all hover:scale-110"
        aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
      >
        <Heart
          className={cn(
            "h-5 w-5 transition-all",
            isFavorite
              ? "fill-destructive text-destructive"
              : "text-foreground/60 hover:text-destructive"
          )}
        />
      </button>

      <div
        className="aspect-square overflow-hidden bg-muted cursor-pointer"
        onClick={onViewDetails}
      >
        <img
          src={image}
          alt={name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
      </div>
      <CardContent className="p-4">
        <h3 className="font-semibold text-lg line-clamp-2 text-card-foreground">
          {name}
        </h3>
        {(meta?.difficulty ||
          prepTimeLabel ||
          meta?.region ||
          dietBadges.length > 0) && (
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium">
            {meta?.difficulty && (
              <Badge
                variant="outline"
                className="bg-primary/10 text-primary border-transparent"
              >
                {difficultyLabels[meta.difficulty] || meta.difficulty}
              </Badge>
            )}
            {prepTimeLabel && (
              <Badge
                variant="outline"
                className="bg-secondary/10 text-secondary border-transparent"
              >
                {prepTimeLabel}
              </Badge>
            )}
            {meta?.region && (
              <Badge
                variant="outline"
                className="border-border/80 text-muted-foreground"
              >
                {meta.region}
              </Badge>
            )}
            {dietBadges.map((label) => (
              <Badge
                key={label}
                variant="outline"
                className="border-emerald-200 bg-emerald-50 text-emerald-700"
              >
                {label}
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
      <CardFooter className="p-4 pt-0">
        <Button
          onClick={onViewDetails}
          variant="secondary"
          className="w-full font-medium"
        >
          View Recipe
        </Button>
      </CardFooter>
    </Card>
  );
};

export default RecipeCard;
