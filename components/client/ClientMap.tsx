import React, { useState, useEffect, useRef } from 'react';
import { DriverLocation } from '../../types';

declare const L: any;

interface ClientMapProps {
  driverLocation: DriverLocation;
  clientAddress: string;
  onClose: () => void;
}

const ClientMap: React.FC<ClientMapProps> = ({ driverLocation, clientAddress, onClose }) => {
  const mapRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const driverMarkerRef = useRef<any>(null);
  const clientMarkerRef = useRef<any>(null);

  useEffect(() => {
    if (mapContainerRef.current && !mapRef.current) {
      const map = L.map(mapContainerRef.current).setView([driverLocation.lat, driverLocation.lng], 15);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
      mapRef.current = map;

      // Driver Marker
      const driverIcon = L.divIcon({
        html: `<div style="font-size: 2rem; transform: rotate(0deg);">🛵</div>`,
        className: '',
        iconSize: [40, 40],
        iconAnchor: [20, 40],
      });
      driverMarkerRef.current = L.marker([driverLocation.lat, driverLocation.lng], { icon: driverIcon }).addTo(map);
      driverMarkerRef.current.bindTooltip(driverLocation.driverName, { permanent: true, direction: 'top', offset: [0, -40], className: 'driver-tooltip' });

      // Client Marker (ask permission)
      navigator.geolocation.getCurrentPosition(pos => {
        const clientPos: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        const clientIcon = L.divIcon({
          html: `<div style="font-size: 2rem;">🏠</div>`,
          className: '',
          iconSize: [40, 40],
          iconAnchor: [20, 40],
        });
        clientMarkerRef.current = L.marker(clientPos, { icon: clientIcon }).addTo(map);
        map.fitBounds([ [driverLocation.lat, driverLocation.lng], clientPos ], { padding: [50, 50] });
      });
    } else if (mapRef.current && driverMarkerRef.current) {
      const newLatLng: [number, number] = [driverLocation.lat, driverLocation.lng];
      driverMarkerRef.current.setLatLng(newLatLng);
      // Optional: re-center map if needed
      // mapRef.current.panTo(newLatLng);
    }
  }, [driverLocation]);


  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50 p-4 animate-fadeIn">
      <div className="bg-brand-card rounded-lg w-full max-w-2xl h-[70vh] flex flex-col p-4 relative">
        <style>{`.driver-tooltip { background-color: black; color: white; border: 1px solid white; border-radius: 5px; padding: 2px 5px; }`}</style>
        <button onClick={onClose} className="absolute top-2 right-2 bg-black/50 text-white rounded-full h-8 w-8 z-10 flex items-center justify-center">&times;</button>
        <div ref={mapContainerRef} className="h-full w-full rounded" />
      </div>
    </div>
  );
};

export default ClientMap;
