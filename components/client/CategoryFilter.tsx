
import React from 'react';

interface CategoryFilterProps {
  categories: string[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
}

const CategoryFilter: React.FC<CategoryFilterProps> = ({ categories, selectedCategory, onSelectCategory }) => {
  const displayCategories = ['all', ...categories];

  return (
    <div className="sticky top-0 z-20 bg-brand-dark/95 backdrop-blur-md border-b border-gray-800 shadow-sm">
      <div className="flex overflow-x-auto no-scrollbar gap-3 px-4 py-3 items-center">
        {displayCategories.map((category) => {
            const isSelected = selectedCategory === category;
            return (
              <button
                key={category}
                onClick={() => onSelectCategory(category)}
                className={`whitespace-nowrap px-4 py-1.5 text-xs font-bold rounded-full transition-all duration-200 flex-shrink-0 border ${
                  isSelected
                    ? 'bg-brand-primary text-white border-brand-primary shadow-md transform scale-105'
                    : 'bg-gray-800 text-gray-300 border-gray-700 hover:bg-gray-700 hover:text-white'
                }`}
              >
                {category === 'all' ? '🍽️ Todos' : category}
              </button>
            );
        })}
      </div>
    </div>
  );
};

export default CategoryFilter;
