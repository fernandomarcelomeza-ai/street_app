
import React from 'react';
import { ClientProfile } from '../../types';

interface ProfileSelectorProps {
    profiles: ClientProfile[];
    selectedProfileId: string | null;
    onSelectProfile: (id: string | null) => void;
    onDeleteProfile: (id: string) => void;
}

const ProfileSelector: React.FC<ProfileSelectorProps> = ({ profiles, selectedProfileId, onSelectProfile, onDeleteProfile }) => {
    return (
        <div className="mb-6">
            <label htmlFor="profile-selector" className="block text-sm font-medium text-gray-300">
                Usar datos guardados
            </label>
            <div className="flex items-center gap-2 mt-1">
                <select
                    id="profile-selector"
                    value={selectedProfileId || ''}
                    onChange={(e) => onSelectProfile(e.target.value || null)}
                    className="flex-grow bg-brand-card rounded border border-gray-600 p-2 text-white font-bold"
                >
                    <option value="">-- Seleccionar --</option>
                    {profiles.map(profile => (
                        <option key={profile.id} value={profile.id}>
                            {profile.name} ({profile.address})
                        </option>
                    ))}
                </select>
                {selectedProfileId && (
                    <button
                        type="button"
                        onClick={() => onDeleteProfile(selectedProfileId)}
                        className="p-2 bg-red-600 hover:bg-red-700 rounded text-white"
                        aria-label="Eliminar perfil seleccionado"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v6a1 1 0 11-2 0V8z" clipRule="evenodd" />
                        </svg>
                    </button>
                )}
            </div>
        </div>
    );
};

export default ProfileSelector;
