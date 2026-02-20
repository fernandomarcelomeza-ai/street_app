import { useState, useEffect, useCallback } from 'react';
import { ClientProfile } from '../types';

const PROFILES_KEY = 'sm_profiles_v1';

export const useClientProfiles = () => {
  const [profiles, setProfiles] = useState<ClientProfile[]>(() => {
    try {
      const storedProfiles = localStorage.getItem(PROFILES_KEY);
      if (storedProfiles) {
        const parsed = JSON.parse(storedProfiles);
        if (Array.isArray(parsed)) {
            // Ensure all profiles have points and lifetimePoints for backward compatibility
            return parsed.map((p: any) => ({ 
                ...p, 
                points: p.points || 0,
                lifetimePoints: p.lifetimePoints || p.points || 0 // If lifetimePoints doesn't exist, initialize from points
            }));
        }
      }
      return [];
    } catch (error) {
      console.error("Error parsing stored profiles:", error);
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
    } catch (error) {
      console.error("Error saving profiles:", error);
    }
  }, [profiles]);

  const finalizeOrderForProfile = useCallback((
    profileData: {
        id: string;
        name: string;
        address: string;
        locality: string;
        phone: string;
        notes: string;
        birthdate?: string;
    }, 
    pointsEarned: number, 
    pointsSpent: number
  ) => {
    console.log('[useClientProfiles] finalizeOrderForProfile START', { profileData, pointsEarned, pointsSpent });
    setProfiles(prevProfiles => {
        const profileIndex = prevProfiles.findIndex(p => p.id === profileData.id);
        
        if (profileIndex > -1) {
            // Update existing profile
            const existingProfile = prevProfiles[profileIndex];
            console.log('[useClientProfiles] Found existing profile to update:', existingProfile);
            const currentPoints = existingProfile.points || 0;
            const currentLifetimePoints = existingProfile.lifetimePoints || existingProfile.points || 0;

            const updatedProfile = {
                ...existingProfile,
                ...profileData, // Merge form data
                points: Math.max(0, currentPoints + pointsEarned - pointsSpent),
                lifetimePoints: currentLifetimePoints + (pointsEarned > 0 ? pointsEarned : 0),
            };
            
            console.log('[useClientProfiles] Profile updated to:', updatedProfile);
            const newProfiles = [...prevProfiles];
            newProfiles[profileIndex] = updatedProfile;
            return newProfiles;

        } else {
            // Create new profile
            console.log('[useClientProfiles] Creating new profile with data:', profileData);
            const newProfile: ClientProfile = {
                ...profileData,
                points: Math.max(0, pointsEarned - pointsSpent),
                lifetimePoints: pointsEarned > 0 ? pointsEarned : 0,
            };
            console.log('[useClientProfiles] New profile created:', newProfile);
            return [...prevProfiles, newProfile];
        }
    });
  }, []);

  const deleteProfile = useCallback((profileId: string) => {
    setProfiles(prevProfiles => prevProfiles.filter(p => p.id !== profileId));
  }, []);

  return { profiles, deleteProfile, finalizeOrderForProfile };
};