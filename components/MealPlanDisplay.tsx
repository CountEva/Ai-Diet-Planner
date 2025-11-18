
import React from 'react';
import { MealPlan, Meal } from '../types';

interface MealPlanDisplayProps {
  plan: MealPlan;
}

const MealCard: React.FC<{ meal: Meal }> = ({ meal }) => (
    <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
        <h4 className="font-semibold text-gray-800">{meal.name}</h4>
        <div className="text-xs text-gray-500 grid grid-cols-2 sm:grid-cols-4 gap-x-2 gap-y-1 mt-2">
            <span>{meal.calories.toFixed(0)} kcal</span>
            <span>{meal.protein.toFixed(1)}g P</span>
            <span>{meal.carbs.toFixed(1)}g C</span>
            <span>{meal.fat.toFixed(1)}g F</span>
        </div>
        <p className="text-sm font-medium text-teal-600 mt-2">${meal.cost.toFixed(2)}</p>
    </div>
);

const MealSection: React.FC<{ title: string; meals: Meal[] }> = ({ title, meals }) => {
    if (!meals || meals.length === 0) return null;

    return (
        <div>
            <h3 className="text-lg font-semibold text-gray-700 mb-3 capitalize border-b pb-2">{title}</h3>
            <div className="space-y-3">
                {meals.map((meal, index) => <MealCard key={`${title}-${index}`} meal={meal} />)}
            </div>
        </div>
    );
};

const StatCard: React.FC<{ label: string; value: string; color: string }> = ({ label, value, color }) => (
    <div className={`p-4 rounded-lg text-white ${color}`}>
        <p className="text-sm opacity-80">{label}</p>
        <p className="text-2xl font-bold">{value}</p>
    </div>
);

const MealPlanDisplay: React.FC<MealPlanDisplayProps> = ({ plan }) => {
  const downloadJson = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(plan, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "diet_plan.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow animate-fade-in">
        <div className="flex justify-between items-start mb-6">
            <div>
                <h2 className="text-2xl font-bold text-gray-900">Your Personalized Diet Plan</h2>
                <p className="text-gray-500">Here's a balanced plan tailored to your needs.</p>
            </div>
            <button 
              onClick={downloadJson}
              className="px-4 py-2 bg-teal-100 text-teal-700 text-sm font-medium rounded-md hover:bg-teal-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500"
              title="Export as JSON"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
        </div>
      
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <StatCard label="Calories" value={plan.dailyCalorieTarget.toFixed(0)} color="bg-blue-500" />
            <StatCard label="Protein" value={`${plan.macros.protein.toFixed(0)}g`} color="bg-red-500" />
            <StatCard label="Carbs" value={`${plan.macros.carbs.toFixed(0)}g`} color="bg-yellow-500" />
            <StatCard label="Fat" value={`${plan.macros.fat.toFixed(0)}g`} color="bg-green-500" />
        </div>

        <div className="text-right mb-6">
            <p className="text-lg font-semibold text-gray-800">
                Total Estimated Cost: <span className="text-teal-600">${plan.totalCost.toFixed(2)}</span>
            </p>
        </div>
      
        <div className="space-y-8">
            <MealSection title="Breakfast" meals={plan.meals.breakfast} />
            <MealSection title="Lunch" meals={plan.meals.lunch} />
            <MealSection title="Dinner" meals={plan.meals.dinner} />
            <MealSection title="Snacks" meals={plan.meals.snacks} />
        </div>
    </div>
  );
};

export default MealPlanDisplay;
