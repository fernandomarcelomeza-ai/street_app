import React, { useEffect, useRef } from 'react';
import { DriverLocation } from '../../types';

declare const L: any;

interface DriverMapProps {
  currentLocation: { lat: number, lng: number };
}

const DriverMap: React.FC<DriverMapProps> = ({ currentLocation }) => {
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (mapContainerRef.current && !mapRef.current) {
      mapRef.current = L.map(mapContainerRef.current).setView([currentLocation.lat, currentLocation.lng], 16);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(mapRef.current);
      
      const icon = L.divIcon({
        html: `<div style="font-size: 2rem;">🛵</div>`,
        className: '',
        iconSize: [40, 40],
        iconAnchor: [20, 40],
      });
      markerRef.current = L.marker([currentLocation.lat, currentLocation.lng], { icon }).addTo(mapRef.current);
    }

  }, []); // Only run once on mount

  useEffect(() => {
    if (mapRef.current && markerRef.current) {
        const newLatLng: [number, number] = [currentLocation.lat, currentLocation.lng];
        mapRef.current.panTo(newLatLng);
        markerRef.current.setLatLng(newLatLng);
    }
  }, [currentLocation]);

  return <div ref={mapContainerRef} className="h-64 w-full rounded-lg" />;
};

export default DriverMap;
