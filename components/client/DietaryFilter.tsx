import React from 'react';
import { DIETARY_TAGS } from '../../types';

interface DietaryFilterProps {
  selectedTags: string[];
  onToggleTag: (tag: string) => void;
}

const DietaryFilter: React.FC<DietaryFilterProps> = ({ selectedTags, onToggleTag }) => {
  return (
    <div className="py-4 border-t border-gray-700/50">
      <div className="flex justify-center items-center flex-wrap gap-2 md:gap-4">
        <span className="text-sm font-semibold text-gray-400 mr-2 hidden sm:inline">Filtrar por:</span>
        {Object.entries(DIETARY_TAGS).map(([key, tag]) => (
          <button
            key={key}
            onClick={() => onToggleTag(key)}
            className={`px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-full transition-all duration-300 flex items-center gap-1.5 ${
              selectedTags.includes(key)
                ? `${tag.color} text-white shadow-lg`
                : 'bg-brand-card text-white hover:bg-gray-600'
            }`}
          >
            <span>{tag.icon}</span>
            <span>{tag.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default DietaryFilter;
