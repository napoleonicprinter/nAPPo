import React, { useMemo, useEffect, useRef, useState } from 'react';
import { ImageOverlay, useMap } from 'react-leaflet';
import { useAppContext, getAvailableSiteMaps } from '../context/AppContext';
import { getMapFallbackUrls } from '../utils/imageUtils';
import L from 'leaflet';

const OverlayFitter = ({ overlays, siteToOpenPopup, serviceSheetMarkerToOpen, isMobileLike }) => {
    const map = useMap();
    const lastZoomedId = useRef(null);
    
    useEffect(() => {
        if (siteToOpenPopup || serviceSheetMarkerToOpen) {
            if (overlays.length > 0) {
                const activeOverlay = overlays[overlays.length - 1];
                if (activeOverlay?.id) {
                    lastZoomedId.current = activeOverlay.id;
                }
            }
            return; // Coordinated by PopupOpener / ServiceSheetPopupOpener
        }
        if (overlays.length > 0) {
            const activeOverlay = overlays[overlays.length - 1];
            if (activeOverlay.bounds && lastZoomedId.current !== activeOverlay.id) {
                lastZoomedId.current = activeOverlay.id;
                const bounds = L.latLngBounds(activeOverlay.bounds);
                const padding = isMobileLike ? [25, 25] : [50, 50];
                const calculatedZoom = map.getBoundsZoom(bounds, false, padding);
                const minZoom = map.getMinZoom() ?? 2.5;
                const maxZoom = map.getMaxZoom() ?? 18;
                const targetZoom = Math.min(maxZoom, Math.max(minZoom, calculatedZoom));
                map.flyTo(bounds.getCenter(), targetZoom, { duration: 0.8 });
            }
        } else {
            lastZoomedId.current = null;
        }
    }, [overlays, map, siteToOpenPopup, serviceSheetMarkerToOpen, isMobileLike]);

    return null;
};

const FallbackImageOverlay = ({ mapData }) => {
    const candidates = useMemo(() => getMapFallbackUrls(mapData.url), [mapData.url]);
    const [urlIndex, setUrlIndex] = useState(0);

    useEffect(() => {
        setUrlIndex(0);
    }, [mapData.url]);

    const currentUrl = candidates[urlIndex] || mapData.url;

    const eventHandlers = useMemo(() => ({
        error: () => {
            setUrlIndex(prev => (prev + 1 < candidates.length ? prev + 1 : prev));
        }
    }), [candidates.length]);

    if (!currentUrl) return null;

    return (
        <ImageOverlay
            url={currentUrl}
            bounds={mapData.bounds}
            opacity={mapData.opacity !== undefined ? mapData.opacity : 1.0}
            interactive={false} // Prevent intercepting clicks
            className="crisp-overlay"
            pane="overlayPane"
            eventHandlers={eventHandlers}
        />
    );
};

const MapOverlaysLayer = () => {
    const { activeMapOverlays, allSites, siteToOpenPopup, serviceSheetMarkerToOpen, previewDevice } = useAppContext();
    const isMobileLike = previewDevice === 'mobile' || previewDevice === 'tablet';

    const overlaysToRender = useMemo(() => {
        if (!activeMapOverlays || activeMapOverlays.length === 0) return [];
        
        const overlays = [];
        (allSites || []).forEach(site => {
            const maps = getAvailableSiteMaps(site);
            if (maps && maps.length > 0) {
                maps.forEach(map => {
                    if (activeMapOverlays.includes(map.id)) {
                        overlays.push(map);
                    }
                });
            }
        });
        
        return overlays;
    }, [activeMapOverlays, allSites]);

    return (
        <>
            <OverlayFitter overlays={overlaysToRender} siteToOpenPopup={siteToOpenPopup} serviceSheetMarkerToOpen={serviceSheetMarkerToOpen} isMobileLike={isMobileLike} />
            {overlaysToRender.map(map => (
                <FallbackImageOverlay key={map.id} mapData={map} />
            ))}
        </>
    );
};

export default MapOverlaysLayer;
