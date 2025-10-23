
import React from 'react';

export const Header: React.FC = () => {
  return (
    <header className="bg-white dark:bg-gray-800 shadow-md">
      <div className="px-4 sm:px-6 lg:px-8 py-4">
        <h1 className="text-3xl font-bold text-blue-600 dark:text-blue-400">
          AI Essay Checker
        </h1>
        <p className="text-gray-600 dark:text-gray-300 mt-1">
          Get instant, intelligent feedback on your writing.
        </p>
      </div>
    </header>
  );
};