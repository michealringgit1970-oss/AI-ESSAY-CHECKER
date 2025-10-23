import React, { useState } from 'react';
import type { RubricCriterion, RubricLevel } from '../types';

interface RubricEditorProps {
  rubric: RubricCriterion[];
  onRubricChange: (rubric: RubricCriterion[]) => void;
  onResetRubric: () => void;
  onSaveRubric: () => void;
}

const LevelItem: React.FC<{
    level: RubricLevel;
    onChange: (updatedLevel: RubricLevel) => void;
    onRemove: () => void;
}> = ({ level, onChange, onRemove }) => {
    return (
        <div className="p-3 bg-gray-100 dark:bg-gray-800 rounded-md border border-gray-300 dark:border-gray-500 space-y-2">
            <div className="flex justify-between items-center">
                <label htmlFor={`level-name-${level.id}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Tahap (Level)
                </label>
                <button onClick={onRemove} className="text-gray-400 hover:text-red-500 dark:text-gray-500 dark:hover:text-red-400 transition-colors" aria-label="Remove level">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>
            <input
                id={`level-name-${level.id}`}
                type="text"
                value={level.level}
                onChange={(e) => onChange({ ...level, level: e.target.value })}
                className="block w-full px-3 py-2 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                placeholder="e.g., Amat Cemerlang (9-10)"
            />
            <label htmlFor={`level-desc-${level.id}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300 pt-1">
                Pernyataan (Description)
            </label>
            <textarea
                id={`level-desc-${level.id}`}
                value={level.description}
                onChange={(e) => onChange({ ...level, description: e.target.value })}
                rows={2}
                className="block w-full px-3 py-2 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                placeholder="Description for this performance level..."
            />
        </div>
    );
};

const CriterionItem: React.FC<{
    criterion: RubricCriterion;
    onChange: (updatedCriterion: RubricCriterion) => void;
    onRemove: () => void;
}> = ({ criterion, onChange, onRemove }) => {
    
    const handleLevelChange = (levelIndex: number, updatedLevel: RubricLevel) => {
        const newLevels = [...criterion.levels];
        newLevels[levelIndex] = updatedLevel;
        onChange({ ...criterion, levels: newLevels });
    };

    const addLevel = () => {
        const newLevel: RubricLevel = {
            id: `level_${Date.now()}`,
            level: '',
            description: '',
        };
        onChange({ ...criterion, levels: [...criterion.levels, newLevel] });
    };

    const removeLevel = (levelIndex: number) => {
        const newLevels = criterion.levels.filter((_, i) => i !== levelIndex);
        onChange({ ...criterion, levels: newLevels });
    };

    return (
        <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-md border border-gray-200 dark:border-gray-600 space-y-4 animate-fade-in">
            <div className="flex justify-between items-start">
                <div className="flex-grow space-y-3">
                     <div>
                        <label htmlFor={`title-${criterion.id}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Criterion Title
                        </label>
                        <input
                            id={`title-${criterion.id}`}
                            type="text"
                            value={criterion.title}
                            onChange={(e) => onChange({ ...criterion, title: e.target.value })}
                            className="mt-1 block w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                            placeholder="e.g., Clarity and Structure"
                        />
                     </div>
                </div>
                 <button onClick={onRemove} className="ml-4 mt-6 text-gray-400 hover:text-red-500 dark:text-gray-500 dark:hover:text-red-400 transition-colors" aria-label="Remove criterion">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                </button>
            </div>

            <div>
                <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Performance Levels</h4>
                <div className="space-y-3">
                    {criterion.levels.map((level, index) => (
                        <LevelItem 
                            key={level.id}
                            level={level}
                            onChange={(updated) => handleLevelChange(index, updated)}
                            onRemove={() => removeLevel(index)}
                        />
                    ))}
                    <button
                        onClick={addLevel}
                        className="inline-flex items-center px-3 py-1.5 border border-gray-300 dark:border-gray-500 text-xs font-medium rounded-md shadow-sm text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    >
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                        </svg>
                        Add Level
                    </button>
                </div>
            </div>
            
             <div>
                <label htmlFor={`score-${criterion.id}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Max Score
                </label>
                <input
                    id={`score-${criterion.id}`}
                    type="number"
                    min="1"
                    value={criterion.maxScore}
                    onChange={(e) => {
                        const score = Math.max(1, Number(e.target.value));
                        onChange({ ...criterion, maxScore: score });
                    }}
                    className="mt-1 block w-full max-w-[120px] px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
            </div>
        </div>
    )
}


export const RubricEditor: React.FC<RubricEditorProps> = ({ rubric, onRubricChange, onResetRubric, onSaveRubric }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [showSaveConfirmation, setShowSaveConfirmation] = useState(false);

    const handleCriterionChange = (index: number, updatedCriterion: RubricCriterion) => {
        const newRubric = [...rubric];
        newRubric[index] = updatedCriterion;
        onRubricChange(newRubric);
    };

    const addCriterion = () => {
        const newCriterion: RubricCriterion = {
            id: `crit${Date.now()}`,
            title: '',
            description: '',
            levels: [{id: `level_${Date.now()}`, level: '', description: ''}],
            maxScore: 10,
        };
        onRubricChange([...rubric, newCriterion]);
    };

    const removeCriterion = (index: number) => {
        const newRubric = rubric.filter((_, i) => i !== index);
        onRubricChange(newRubric);
    };

    const handleSaveClick = () => {
        onSaveRubric();
        setShowSaveConfirmation(true);
        setTimeout(() => {
            setShowSaveConfirmation(false);
        }, 2500); // Show confirmation for 2.5 seconds
    };

    return (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg mb-8">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex justify-between items-center p-6 text-left"
                aria-expanded={isOpen}
                aria-controls="rubric-editor-panel"
            >
                <h2 className="text-2xl font-semibold text-gray-800 dark:text-white">Evaluation Rubric</h2>
                <svg
                    className={`h-6 w-6 transform transition-transform text-gray-500 dark:text-gray-400 ${isOpen ? 'rotate-180' : ''}`}
                    xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>
            {isOpen && (
                <div id="rubric-editor-panel" className="p-6 pt-0 space-y-4 border-t border-gray-200 dark:border-gray-700">
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-4">Define the criteria for evaluating the essay. The AI will use this rubric to generate feedback.</p>
                    {rubric.map((criterion, index) => (
                        <CriterionItem
                            key={criterion.id}
                            criterion={criterion}
                            onChange={(updated) => handleCriterionChange(index, updated)}
                            onRemove={() => removeCriterion(index)}
                        />
                    ))}
                    <div className="flex items-center space-x-3 pt-2">
                         <button
                            onClick={addCriterion}
                            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                        >
                             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                            </svg>
                            Add Criterion
                        </button>
                        <button
                            onClick={handleSaveClick}
                            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                        >
                           <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                             <path strokeLinecap="round" strokeLinejoin="round" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                           </svg>
                            Save Rubric
                        </button>
                        <button
                            onClick={onResetRubric}
                            className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-500 text-sm font-medium rounded-md shadow-sm text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h5M20 20v-5h-5M4 4l16 16" />
                            </svg>
                            Reset Rubric
                        </button>
                    </div>
                    {showSaveConfirmation && (
                        <div className="mt-2 text-sm font-medium text-green-700 dark:text-green-400 animate-fade-in">
                            ✓ Rubric saved successfully!
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};