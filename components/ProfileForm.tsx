
import React, { useState, useMemo } from 'react';
import { UserProfile } from '../types';
import { ACTIVITY_LEVELS, DIETARY_PREFERENCES, ALLERGENS } from '../constants';

interface ProfileFormProps {
  onSubmit: (profile: UserProfile) => void;
  isLoading: boolean;
}

// Reusable Input Component
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  id: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(({ label, id, ...props }, ref) => (
  <div>
    <label htmlFor={id} className="block text-sm font-medium text-gray-700">{label}</label>
    <input
      ref={ref}
      id={id}
      className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-teal-500 focus:border-teal-500 sm:text-sm"
      {...props}
    />
  </div>
));

// Reusable Select Component
interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  id: string;
  children: React.ReactNode;
}
const Select = React.forwardRef<HTMLSelectElement, SelectProps>(({label, id, children, ...props}, ref) => (
  <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700">{label}</label>
      <select 
          ref={ref}
          id={id}
          className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-teal-500 focus:border-teal-500 sm:text-sm rounded-md"
          {...props}
      >
          {children}
      </select>
  </div>
));


const ProfileForm: React.FC<ProfileFormProps> = ({ onSubmit, isLoading }) => {
    const [profile, setProfile] = useState<Partial<UserProfile>>({
        age: 25,
        gender: 'male',
        height: 180,
        weight: 75,
        activityLevel: 'moderate',
        dietaryPreferences: 'None',
        allergens: [],
        budget: 20
    });
    const [errors, setErrors] = useState<Record<string, string>>({});

    const handleAllergenChange = (allergen: string) => {
        setProfile(prev => ({
            ...prev,
            allergens: prev.allergens?.includes(allergen)
                ? prev.allergens.filter(a => a !== allergen)
                : [...(prev.allergens || []), allergen]
        }));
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
    
    const memoizedAllergens = useMemo(() => ALLERGENS, []);

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <h2 className="text-xl font-semibold mb-4 text-gray-900">Your Profile</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Input label="Age" id="age" type="number" value={profile.age || ''} onChange={e => setProfile({ ...profile, age: +e.target.value })} required />
            {errors.age && <p className="text-red-500 text-xs mt-1">{errors.age}</p>}
          </div>
          <Select label="Gender" id="gender" value={profile.gender} onChange={e => setProfile({ ...profile, gender: e.target.value as 'male' | 'female' })}>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </Select>
          <div>
            <Input label="Height (cm)" id="height" type="number" value={profile.height || ''} onChange={e => setProfile({ ...profile, height: +e.target.value })} required />
            {errors.height && <p className="text-red-500 text-xs mt-1">{errors.height}</p>}
          </div>
          <div>
            <Input label="Weight (kg)" id="weight" type="number" value={profile.weight || ''} onChange={e => setProfile({ ...profile, weight: +e.target.value })} required />
            {errors.weight && <p className="text-red-500 text-xs mt-1">{errors.weight}</p>}
          </div>
        </div>
        
        <Select label="Activity Level" id="activityLevel" value={profile.activityLevel} onChange={e => setProfile({ ...profile, activityLevel: e.target.value as UserProfile['activityLevel'] })}>
          {ACTIVITY_LEVELS.map(level => (
            <option key={level.value} value={level.value}>{level.label}</option>
          ))}
        </Select>

        <Select label="Dietary Preference" id="dietaryPreference" value={profile.dietaryPreferences} onChange={e => setProfile({ ...profile, dietaryPreferences: e.target.value })}>
            {DIETARY_PREFERENCES.map(pref => <option key={pref} value={pref}>{pref}</option>)}
        </Select>

        <div>
          <label className="block text-sm font-medium text-gray-700">Allergens</label>
          <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2">
            {memoizedAllergens.map(allergen => (
              <div key={allergen} className="flex items-center">
                <input
                  id={allergen}
                  name={allergen}
                  type="checkbox"
                  checked={profile.allergens?.includes(allergen)}
                  onChange={() => handleAllergenChange(allergen)}
                  className="h-4 w-4 text-teal-600 focus:ring-teal-500 border-gray-300 rounded"
                />
                <label htmlFor={allergen} className="ml-2 block text-sm text-gray-900">{allergen}</label>
              </div>
            ))}
          </div>
        </div>

        <div>
          <Input label="Daily Budget ($)" id="budget" type="number" value={profile.budget || ''} onChange={e => setProfile({ ...profile, budget: +e.target.value })} required />
          {errors.budget && <p className="text-red-500 text-xs mt-1">{errors.budget}</p>}
        </div>

        <button 
          type="submit" 
          disabled={isLoading}
          className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 disabled:bg-teal-300 disabled:cursor-not-allowed"
        >
          {isLoading ? 'Generating...' : 'Generate Diet Plan'}
        </button>
      </form>
    </div>
  );
};

export default ProfileForm;
