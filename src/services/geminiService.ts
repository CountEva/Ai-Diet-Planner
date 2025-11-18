import { GoogleGenAI, Type } from "@google/genai";
import { UserProfile, MealPlan } from "../types";

// Fix: Use process.env.API_KEY as per guidelines. This resolves the 'env' property error.
if (!process.env.API_KEY) {
  // Fix: Update error message for missing API key.
  throw new Error("API_KEY environment variable not set");
}

// Fix: Directly use process.env.API_KEY for initialization.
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
                breakfast: { 
                    type: Type.ARRAY, 
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            name: { type: Type.STRING },
                            calories: { type: Type.NUMBER },
                            protein: { type: Type.NUMBER },
                            carbs: { type: Type.NUMBER },
                            fat: { type: Type.NUMBER },
                            cost: { type: Type.NUMBER, description: "Estimated cost for this meal item in USD." },
                        },
                        required: ["name", "calories", "protein", "carbs", "fat", "cost"]
                    }
                },
                lunch: { 
                    type: Type.ARRAY, 
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            name: { type: Type.STRING },
                            calories: { type: Type.NUMBER },
                            protein: { type: Type.NUMBER },
                            carbs: { type: Type.NUMBER },
                            fat: { type: Type.NUMBER },
                            cost: { type: Type.NUMBER, description: "Estimated cost for this meal item in USD." },
                        },
                        required: ["name", "calories", "protein", "carbs", "fat", "cost"]
                    }
                },
                dinner: { 
                    type: Type.ARRAY, 
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            name: { type: Type.STRING },
                            calories: { type: Type.NUMBER },
                            protein: { type: Type.NUMBER },
                            carbs: { type: Type.NUMBER },
                            fat: { type: Type.NUMBER },
                            cost: { type: Type.NUMBER, description: "Estimated cost for this meal item in USD." },
                        },
                        required: ["name", "calories", "protein", "carbs", "fat", "cost"]
                    }
                },
                snacks: { 
                    type: Type.ARRAY, 
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            name: { type: Type.STRING },
                            calories: { type: Type.NUMBER },
                            protein: { type: Type.NUMBER },
                            carbs: { type: Type.NUMBER },
                            fat: { type: Type.NUMBER },
                            cost: { type: Type.NUMBER, description: "Estimated cost for this meal item in USD." },
                        },
                        required: ["name", "calories", "protein", "carbs", "fat", "cost"]
                    }
                },
            },
            required: ["breakfast", "lunch", "dinner", "snacks"]
        },
        totalCost: { type: Type.NUMBER, description: "Sum of all meal costs for the day." },
    },
    required: ["dailyCalorieTarget", "macros", "meals", "totalCost"]
};

const createPrompt = (profile: UserProfile): string => {
    return `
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
        - For men: BMR = 10 * weight (kg) + 6.25 * height (cm) - 5 * age (y) + 5
        - For women: BMR = 10 * weight (kg) + 6.25 * height (cm) - 5 * age (y) - 161
    2.  Calculate Total Daily Energy Expenditure (TDEE) by multiplying BMR with the appropriate activity factor:
        - Sedentary: 1.2
        - Lightly active: 1.375
        - Moderately active: 1.55
        - Very active: 1.725
        - Extra active: 1.9
    3.  Set the daily calorie target to the calculated TDEE.
    4.  Determine macronutrient targets (Protein, Carbs, Fat) based on a balanced diet (e.g., 40% carbs, 30% protein, 30% fat).
    5.  Generate a full day's meal plan (Breakfast, Lunch, Dinner, and Snacks).
        - The meals should be practical, cost-effective, and adhere strictly to the user's dietary preferences and allergens.
        - The total calories and macros for the day should be as close as possible to the calculated targets.
        - The total estimated cost of all meals must not exceed the daily budget of $${profile.budget}.
        - For each meal item, provide its name, estimated calories, protein, carbs, fat, and cost.
    
    Provide the output in the specified JSON format. Ensure all numerical values are numbers, not strings.
    `;
};


export const generateDietPlan = async (profile: UserProfile): Promise<MealPlan> => {
    const prompt = createPrompt(profile);
    
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            // Fix: Simplified the contents to pass the prompt string directly.
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: mealPlanSchema,
            },
        });

        const jsonString = response.text.trim();
        const plan: MealPlan = JSON.parse(jsonString);
        return plan;
    } catch (error) {
        console.error("Error generating diet plan from Gemini API:", error);
        throw new Error("Could not generate a valid diet plan.");
    }
};