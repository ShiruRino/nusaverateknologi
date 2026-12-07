import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { isSafeUrl } from '@/lib/public-html';
import type { SiteSettingsData } from '@/types/cms';

interface ContactMapProps {
    mapConfig: SiteSettingsData['map'];
}

export function ContactMap({ mapConfig }: ContactMapProps) {
    const mapContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const container = mapContainerRef.current;
        if (!container) {
            return;
        }

        const map = L.map(container, {
            center: [mapConfig.latitude, mapConfig.longitude],
            zoom: mapConfig.zoom || 15,
            scrollWheelZoom: false,
            zoomControl: true,
        });

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap contributors',
            maxZoom: 19,
        }).addTo(map);

        const safeMarkerUrl = isSafeUrl(mapConfig.marker_url)
            ? mapConfig.marker_url
            : '/images/public/marker.png';

        const icon = L.icon({
            iconUrl: safeMarkerUrl,
            iconSize: [40, 40],
            iconAnchor: [20, 20],
            popupAnchor: [0, -26],
        });

        const marker = L.marker([mapConfig.latitude, mapConfig.longitude], {
            icon,
        }).addTo(map);

        if (mapConfig.popup_text) {
            const popupContent = document.createElement('span');
            popupContent.textContent = mapConfig.popup_text;
            marker.bindPopup(popupContent);
        }

        const applyDesktopPan = () => {
            map.invalidateSize({ animate: false });
            map.setView(
                [mapConfig.latitude, mapConfig.longitude],
                mapConfig.zoom || 15,
                {
                    animate: false,
                },
            );

            if (window.innerWidth > 1064 && container.clientWidth > 0) {
                map.panBy([-container.clientWidth * 0.15, 0], {
                    animate: false,
                });
            }
        };

        const rafId = window.requestAnimationFrame(applyDesktopPan);

        const handleResize = () => {
            applyDesktopPan();
        };

        window.addEventListener('resize', handleResize);

        return () => {
            window.cancelAnimationFrame(rafId);
            window.removeEventListener('resize', handleResize);
            map.remove();
        };
    }, [
        mapConfig.latitude,
        mapConfig.longitude,
        mapConfig.marker_url,
        mapConfig.popup_text,
        mapConfig.zoom,
    ]);

    return (
        <div className="map-container">
            <div
                id="map-single"
                ref={mapContainerRef}
                className="map"
                aria-label="Nusavera studio location map"
            />
        </div>
    );
}
