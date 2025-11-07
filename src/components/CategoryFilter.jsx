import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";

const CategoryFilter = ({ onCategorySelect, selectedCategory }) => {
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const response = await fetch(
        "https://www.themealdb.com/api/json/v1/1/list.php?c=list"
      );
      const data = await response.json();
      if (data.meals) {
        setCategories(data.meals);
      }
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto">
      <div className="mb-3">
        <h3 className="text-sm font-semibold text-foreground mb-3">
          Filter by Category
        </h3>
        <div className="flex flex-wrap gap-2">
          {categories.map((category) => (
            <Badge
              key={category.strCategory}
              variant={
                selectedCategory === category.strCategory
                  ? "default"
                  : "outline"
              }
              className="cursor-pointer transition-all hover:scale-105"
              onClick={() =>
                onCategorySelect(
                  selectedCategory === category.strCategory
                    ? null
                    : category.strCategory
                )
              }
            >
              {category.strCategory}
              {selectedCategory === category.strCategory && (
                <X className="ml-1 h-3 w-3" />
              )}
            </Badge>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CategoryFilter;
