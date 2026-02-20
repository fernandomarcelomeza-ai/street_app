import React from 'react';

interface CategoryFilterProps {
  categories: string[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
}

const CategoryFilter: React.FC<CategoryFilterProps> = ({ categories, selectedCategory, onSelectCategory }) => {
  const displayCategories = ['all', ...categories];

  return (
    <div className="py-4">
      <div className="flex justify-center flex-wrap gap-2 md:gap-4">
        {displayCategories.map((category) => (
          <button
            key={category}
            onClick={() => onSelectCategory(category)}
            className={`px-4 py-2 text-sm md:text-base font-semibold rounded-full transition-all duration-300 ${
              selectedCategory === category
                ? 'bg-brand-primary text-brand-dark shadow-lg'
                : 'bg-brand-card text-white hover:bg-gray-600'
            }`}
          >
            {category === 'all' ? 'Todos' : category}
          </button>
        ))}
      </div>
    </div>
  );
};

export default CategoryFilter;