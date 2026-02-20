
import React, { useState, useEffect, useRef } from 'react';
import { DriverLocation } from '../../types';
import { fetchDriverLocations } from '../../services/googleSheetsService';
import LoadingSpinner from '../common/LoadingSpinner';

declare const L: any; // Leaflet is loaded from CDN

interface FleetMapProps {
    scriptUrl?: string;
}

const FleetMap: React.FC<FleetMapProps> = ({ scriptUrl }) => {
    const mapRef = useRef<any>(null);
    const mapContainerRef = useRef<HTMLDivElement>(null);
    const markersRef = useRef<any>({});
    const [locations, setLocations] = useState<DriverLocation[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        if (mapContainerRef.current && !mapRef.current) {
            mapRef.current = L.map(mapContainerRef.current).setView([-34.6037, -58.3816], 12); // Centered on Buenos Aires
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            }).addTo(mapRef.current);
        }

        return () => {
            if (mapRef.current) {
                mapRef.current.remove();
                mapRef.current = null;
            }
        };
    }, []);

    useEffect(() => {
        const fetchAndSetLocations = async () => {
            if (!scriptUrl) {
                setError('URL del script no configurada.');
                setIsLoading(false);
                return;
            }
            try {
                const result = await fetchDriverLocations(scriptUrl);
                if (result.success && result.data) {
                    setLocations(result.data);
                    setError('');
                } else {
                    setError('No se pudo obtener la ubicación de la flota.');
                }
            } catch (e) {
                setError('Error de conexión al buscar ubicaciones.');
            } finally {
                setIsLoading(false);
            }
        };

        fetchAndSetLocations();
        const interval = setInterval(fetchAndSetLocations, 10000); // Updated to 10 seconds
        return () => clearInterval(interval);
    }, [scriptUrl]);

    useEffect(() => {
        if (!mapRef.current) return;

        const currentMarkerIds = Object.keys(markersRef.current);
        const newLocationIds = locations.map(loc => loc.driverId);

        // Remove markers for drivers no longer active
        currentMarkerIds.forEach(driverId => {
            if (!newLocationIds.includes(driverId)) {
                markersRef.current[driverId].remove();
                delete markersRef.current[driverId];
            }
        });

        // Add or update markers
        locations.forEach(loc => {
            const position: [number, number] = [loc.lat, loc.lng];
            if (markersRef.current[loc.driverId]) {
                markersRef.current[loc.driverId].setLatLng(position);
            } else {
                const icon = L.divIcon({
                    html: `<div style="background-color: black; color: white; border: 2px solid cyan; border-radius: 5px; padding: 2px 5px; font-size: 10px; font-weight: bold; text-align: center;">🛵 ${loc.driverName}</div>`,
                    className: '',
                    iconSize: [80, 20],
                    iconAnchor: [40, 10],
                });
                const marker = L.marker(position, { icon }).addTo(mapRef.current);
                markersRef.current[loc.driverId] = marker;
            }
        });

    }, [locations]);


    return (
        <div className="bg-gray-800 p-2 rounded-lg border border-gray-700 h-96 relative">
            {isLoading && <div className="absolute inset-0 bg-black/50 flex justify-center items-center z-10"><LoadingSpinner /></div>}
            {error && <div className="absolute inset-0 bg-red-900/80 flex justify-center items-center z-10 text-red-200 p-4">{error}</div>}
            <div ref={mapContainerRef} className="h-full w-full rounded" />
        </div>
    );
};

export default FleetMap;
