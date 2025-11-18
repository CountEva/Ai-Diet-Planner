
import React, { useState, useCallback } from 'react';
import { UserProfile, MealPlan } from './types';
import ProfileForm from './components/ProfileForm';
import MealPlanDisplay from './components/MealPlanDisplay';
import { generateDietPlan } from './services/geminiService';

const App: React.FC = () => {
  const [mealPlan, setMealPlan] = useState<MealPlan | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleProfileSubmit = useCallback(async (profile: UserProfile) => {
    setIsLoading(true);
    setError(null);
    setMealPlan(null);
    try {
      const plan = await generateDietPlan(profile);
      setMealPlan(plan);
    } catch (err) {
      setError('Failed to generate diet plan. Please check your API key and try again.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  return (
    <div className="bg-gray-50 min-h-screen text-gray-800 font-sans">
      <header className="bg-white shadow-sm">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <h1 className="text-3xl font-bold text-teal-600 tracking-tight">
            AI-Powered Diet Planner
          </h1>
          <p className="text-gray-500 mt-1">
            Your personalized guide to healthier eating.
          </p>
        </div>
      </header>
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <ProfileForm onSubmit={handleProfileSubmit} isLoading={isLoading} />
          </div>
          <div className="lg:col-span-2">
            {isLoading && (
              <div className="flex flex-col items-center justify-center h-full bg-white rounded-lg shadow p-8">
                <div className="loader ease-linear rounded-full border-8 border-t-8 border-gray-200 h-24 w-24 mb-4 animate-spin" style={{borderTopColor: '#14b8a6'}}></div>
                <h2 className="text-center text-xl font-semibold text-gray-700">Generating Your Plan...</h2>
                <p className="text-center text-gray-500 mt-2">Our AI is crunching the numbers and preparing a personalized diet just for you. This might take a moment.</p>
              </div>
            )}
            {error && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg relative" role="alert">
                <strong className="font-bold">Oops! </strong>
                <span className="block sm:inline">{error}</span>
              </div>
            )}
            {mealPlan && !isLoading && <MealPlanDisplay plan={mealPlan} />}
            {!mealPlan && !isLoading && !error && (
                <div className="flex flex-col items-center justify-center h-full bg-white rounded-lg shadow p-8 text-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-20 w-20 text-teal-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                    </svg>
                    <h2 className="text-2xl font-bold text-gray-800">Welcome!</h2>
                    <p className="text-gray-500 mt-2">Fill out your profile on the left to get started and receive a personalized diet plan.</p>
                </div>
            )}
          </div>
        </div>
      </main>
      <footer className="text-center py-4 text-gray-500 text-sm">
        <p>Built with React, Tailwind CSS, and the Gemini API.</p>
      </footer>
    </div>
  );
};

export default App;
