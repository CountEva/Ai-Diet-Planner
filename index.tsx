import React, { useState, useCallback, useMemo } from 'react';
import ReactDOM from 'react-dom/client';
import { GoogleGenAI, Type } from "@google/genai";

// --- TYPES ---
interface UserProfile {
  age: number;
  gender: 'male' | 'female';
  height: number; // in cm
  weight: number; // in kg
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
  dietaryPreferences: string;
  allergens: string[];
  budget: number; // daily budget
}

interface Meal {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  cost: number;
}

interface MealPlan {
  dailyCalorieTarget: number;
  macros: {
    protein: number;
    carbs: number;
    fat: number;
  };
  meals: {
    breakfast: Meal[];
    lunch: Meal[];
    dinner: Meal[];
    snacks: Meal[];
  };
  totalCost: number;
}

// --- CONSTANTS ---
const ACTIVITY_LEVELS = [
  { value: 'sedentary', label: 'Sedentary (little or no exercise)' },
  { value: 'light', label: 'Lightly active (light exercise/sports 1-3 days/week)' },
  { value: 'moderate', label: 'Moderately active (moderate exercise/sports 3-5 days/week)' },
  { value: 'active', label: 'Very active (hard exercise/sports 6-7 days a week)' },
  { value: 'very_active', label: 'Extra active (very hard exercise/sports & physical job)' },
];

const DIETARY_PREFERENCES = [
    'None',
    'Vegetarian',
    'Vegan',
    'Pescatarian',
    'Gluten-Free',
    'Keto',
    'Paleo',
];

const ALLERGENS = [
    'Dairy',
    'Eggs',
    'Peanuts',
    'Tree Nuts',
    'Soy',
    'Wheat',
    'Fish',
    'Shellfish',
];

// --- GEMINI API SERVICE ---
const generateDietPlan = async (profile: UserProfile): Promise<MealPlan> => {
    if (!process.env.API_KEY) {
      throw new Error("API_KEY environment variable not set");
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const mealPlanSchema = {
        type: Type.OBJECT,
        properties: {
            dailyCalorieTarget: { type: Type.NUMBER, description: "Calculated total daily calorie target." },
            macros: {
                type: Type.OBJECT,
                properties: {
                    protein: { type: Type.NUMBER, description: "Target daily protein in grams." },
                    carbs: { type: Type.NUMBER, description: "Target daily carbohydrates in grams." },
                    fat: { type: Type.NUMBER, description: "Target daily fat in grams." },
                },
                required: ["protein", "carbs", "fat"]
            },
            meals: {
                type: Type.OBJECT,
                properties: {
                    breakfast: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, calories: { type: Type.NUMBER }, protein: { type: Type.NUMBER }, carbs: { type: Type.NUMBER }, fat: { type: Type.NUMBER }, cost: { type: Type.NUMBER, description: "Estimated cost for this meal item in USD." }, }, required: ["name", "calories", "protein", "carbs", "fat", "cost"] } },
                    lunch: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, calories: { type: Type.NUMBER }, protein: { type: Type.NUMBER }, carbs: { type: Type.NUMBER }, fat: { type: Type.NUMBER }, cost: { type: Type.NUMBER, description: "Estimated cost for this meal item in USD." }, }, required: ["name", "calories", "protein", "carbs", "fat", "cost"] } },
                    dinner: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, calories: { type: Type.NUMBER }, protein: { type: Type.NUMBER }, carbs: { type: Type.NUMBER }, fat: { type: Type.NUMBER }, cost: { type: Type.NUMBER, description: "Estimated cost for this meal item in USD." }, }, required: ["name", "calories", "protein", "carbs", "fat", "cost"] } },
                    snacks: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, calories: { type: Type.NUMBER }, protein: { type: Type.NUMBER }, carbs: { type: Type.NUMBER }, fat: { type: Type.NUMBER }, cost: { type: Type.NUMBER, description: "Estimated cost for this meal item in USD." }, }, required: ["name", "calories", "protein", "carbs", "fat", "cost"] } },
                },
                required: ["breakfast", "lunch", "dinner", "snacks"]
            },
            totalCost: { type: Type.NUMBER, description: "Sum of all meal costs for the day." },
        },
        required: ["dailyCalorieTarget", "macros", "meals", "totalCost"]
    };

    const createPrompt = (profile: UserProfile): string => `
    Please act as an expert nutritionist and diet planner.
    Based on the following user profile, create a detailed, personalized, and adaptive daily diet plan.

    User Profile:
    - Age: ${profile.age}
    - Gender: ${profile.gender}
    - Height: ${profile.height} cm
    - Weight: ${profile.weight} kg
    - Activity Level: ${profile.activityLevel}
    - Dietary Preferences: ${profile.dietaryPreferences}
    - Known Allergens: ${profile.allergens.join(', ') || 'None'}
    - Daily Budget: $${profile.budget.toFixed(2)} USD

    Your tasks are:
    1.  Calculate Basal Metabolic Rate (BMR) using the Mifflin-St Jeor equation.
    2.  Calculate Total Daily Energy Expenditure (TDEE) by multiplying BMR with the appropriate activity factor.
    3.  Set the daily calorie target to the calculated TDEE.
    4.  Determine macronutrient targets (Protein, Carbs, Fat) based on a balanced diet (e.g., 40% carbs, 30% protein, 30% fat).
    5.  Generate a full day's meal plan (Breakfast, Lunch, Dinner, and Snacks).
        - The meals should be practical, cost-effective, and adhere strictly to the user's dietary preferences and allergens.
        - The total calories and macros for the day should be as close as possible to the calculated targets.
        - The total estimated cost of all meals must not exceed the daily budget of $${profile.budget}.
    
    Provide the output in the specified JSON format. Ensure all numerical values are numbers, not strings.
    `;

    const prompt = createPrompt(profile);
    
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: mealPlanSchema,
            },
        });
        const jsonString = response.text.trim();
        return JSON.parse(jsonString);
    } catch (error) {
        console.error("Error generating diet plan from Gemini API:", error);
        throw new Error("Could not generate a valid diet plan.");
    }
};

// --- COMPONENTS ---

// ProfileForm Component
const ProfileForm: React.FC<{ onSubmit: (profile: UserProfile) => void; isLoading: boolean; }> = ({ onSubmit, isLoading }) => {
    const [profile, setProfile] = useState<Partial<UserProfile>>({ age: 25, gender: 'male', height: 180, weight: 75, activityLevel: 'moderate', dietaryPreferences: 'None', allergens: [], budget: 20 });
    const [errors, setErrors] = useState<Record<string, string>>({});

    const handleAllergenChange = (allergen: string) => {
        setProfile(prev => ({ ...prev, allergens: prev.allergens?.includes(allergen) ? prev.allergens.filter(a => a !== allergen) : [...(prev.allergens || []), allergen] }));
    };

    const validateForm = (): boolean => {
      const newErrors: Record<string, string> = {};
      if (!profile.age || profile.age <= 0) newErrors.age = "Age must be a positive number.";
      if (!profile.height || profile.height <= 0) newErrors.height = "Height must be a positive number.";
      if (!profile.weight || profile.weight <= 0) newErrors.weight = "Weight must be a positive number.";
      if (!profile.budget || profile.budget <= 0) newErrors.budget = "Budget must be a positive number.";
      setErrors(newErrors);
      return Object.keys(newErrors).length === 0;
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (validateForm()) {
            onSubmit(profile as UserProfile);
        }
    };
    
    return (
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4 text-gray-900">Your Profile</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label htmlFor="age" className="block text-sm font-medium text-gray-700">Age</label>
                    <input id="age" type="number" value={profile.age || ''} onChange={e => setProfile({ ...profile, age: +e.target.value })} required className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-teal-500 focus:border-teal-500 sm:text-sm" />
                    {errors.age && <p className="text-red-500 text-xs mt-1">{errors.age}</p>}
                </div>
                <div>
                    <label htmlFor="gender" className="block text-sm font-medium text-gray-700">Gender</label>
                    <select id="gender" value={profile.gender} onChange={e => setProfile({ ...profile, gender: e.target.value as 'male' | 'female' })} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-teal-500 focus:border-teal-500 sm:text-sm rounded-md">
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                    </select>
                </div>
                <div>
                    <label htmlFor="height" className="block text-sm font-medium text-gray-700">Height (cm)</label>
                    <input id="height" type="number" value={profile.height || ''} onChange={e => setProfile({ ...profile, height: +e.target.value })} required className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-teal-500 focus:border-teal-500 sm:text-sm" />
                    {errors.height && <p className="text-red-500 text-xs mt-1">{errors.height}</p>}
                </div>
                <div>
                    <label htmlFor="weight" className="block text-sm font-medium text-gray-700">Weight (kg)</label>
                    <input id="weight" type="number" value={profile.weight || ''} onChange={e => setProfile({ ...profile, weight: +e.target.value })} required className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-teal-500 focus:border-teal-500 sm:text-sm" />
                    {errors.weight && <p className="text-red-500 text-xs mt-1">{errors.weight}</p>}
                </div>
            </div>
            
            <div>
                <label htmlFor="activityLevel" className="block text-sm font-medium text-gray-700">Activity Level</label>
                <select id="activityLevel" value={profile.activityLevel} onChange={e => setProfile({ ...profile, activityLevel: e.target.value as UserProfile['activityLevel'] })} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-teal-500 focus:border-teal-500 sm:text-sm rounded-md">
                  {ACTIVITY_LEVELS.map(level => <option key={level.value} value={level.value}>{level.label}</option>)}
                </select>
            </div>
    
            <div>
                <label htmlFor="dietaryPreference" className="block text-sm font-medium text-gray-700">Dietary Preference</label>
                <select id="dietaryPreference" value={profile.dietaryPreferences} onChange={e => setProfile({ ...profile, dietaryPreferences: e.target.value })} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-teal-500 focus:border-teal-500 sm:text-sm rounded-md">
                    {DIETARY_PREFERENCES.map(pref => <option key={pref} value={pref}>{pref}</option>)}
                </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Allergens</label>
              <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2">
                {ALLERGENS.map(allergen => (
                  <div key={allergen} className="flex items-center">
                    <input id={allergen} type="checkbox" checked={profile.allergens?.includes(allergen)} onChange={() => handleAllergenChange(allergen)} className="h-4 w-4 text-teal-600 focus:ring-teal-500 border-gray-300 rounded" />
                    <label htmlFor={allergen} className="ml-2 block text-sm text-gray-900">{allergen}</label>
                  </div>
                ))}
              </div>
            </div>
    
            <div>
                <label htmlFor="budget" className="block text-sm font-medium text-gray-700">Daily Budget ($)</label>
                <input id="budget" type="number" value={profile.budget || ''} onChange={e => setProfile({ ...profile, budget: +e.target.value })} required className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-teal-500 focus:border-teal-500 sm:text-sm" />
                {errors.budget && <p className="text-red-500 text-xs mt-1">{errors.budget}</p>}
            </div>
    
            <button type="submit" disabled={isLoading} className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 disabled:bg-teal-300 disabled:cursor-not-allowed">
              {isLoading ? 'Generating...' : 'Generate Diet Plan'}
            </button>
          </form>
        </div>
      );
};

// MealPlanDisplay Component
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
            <div className="space-y-3">{meals.map((meal, index) => <MealCard key={`${title}-${index}`} meal={meal} />)}</div>
        </div>
    );
};
const StatCard: React.FC<{ label: string; value: string; color: string }> = ({ label, value, color }) => (
    <div className={`p-4 rounded-lg text-white ${color}`}>
        <p className="text-sm opacity-80">{label}</p>
        <p className="text-2xl font-bold">{value}</p>
    </div>
);
const MealPlanDisplay: React.FC<{ plan: MealPlan }> = ({ plan }) => {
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
            <button onClick={downloadJson} className="p-2 bg-teal-100 text-teal-700 rounded-md hover:bg-teal-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500" title="Export as JSON">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
            </button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <StatCard label="Calories" value={plan.dailyCalorieTarget.toFixed(0)} color="bg-blue-500" />
            <StatCard label="Protein" value={`${plan.macros.protein.toFixed(0)}g`} color="bg-red-500" />
            <StatCard label="Carbs" value={`${plan.macros.carbs.toFixed(0)}g`} color="bg-yellow-500" />
            <StatCard label="Fat" value={`${plan.macros.fat.toFixed(0)}g`} color="bg-green-500" />
        </div>
        <div className="text-right mb-6"><p className="text-lg font-semibold text-gray-800">Total Estimated Cost: <span className="text-teal-600">${plan.totalCost.toFixed(2)}</span></p></div>
        <div className="space-y-8">
            <MealSection title="Breakfast" meals={plan.meals.breakfast} />
            <MealSection title="Lunch" meals={plan.meals.lunch} />
            <MealSection title="Dinner" meals={plan.meals.dinner} />
            <MealSection title="Snacks" meals={plan.meals.snacks} />
        </div>
    </div>
  );
};

// --- MAIN APP ---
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
          <h1 className="text-3xl font-bold text-teal-600 tracking-tight">AI-Powered Diet Planner</h1>
          <p className="text-gray-500 mt-1">Your personalized guide to healthier eating.</p>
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
                <p className="text-center text-gray-500 mt-2">Our AI is preparing a personalized diet just for you. This may take a moment.</p>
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
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-20 w-20 text-teal-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>
                    <h2 className="text-2xl font-bold text-gray-800">Welcome!</h2>
                    <p className="text-gray-500 mt-2">Fill out your profile on the left to get started.</p>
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

// --- RENDER APP ---
const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}
const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
