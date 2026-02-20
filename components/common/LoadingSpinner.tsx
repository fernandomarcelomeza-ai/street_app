
import React from 'react';

const LoadingSpinner: React.FC<{ size?: 'sm' | 'md' }> = ({ size = 'md' }) => {
  const sizeClasses = size === 'sm' ? 'h-5 w-5 border-2' : 'h-8 w-8 border-b-2';
  return (
    <div className="flex justify-center items-center">
      <div className={`animate-spin rounded-full ${sizeClasses} border-brand-primary`}></div>
    </div>
  );
};

export default LoadingSpinner;