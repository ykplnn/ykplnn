/**
 * controls.js
 * Harita kontrollerini (ScaleLine, MousePosition, Attribution) ekler ve yapılandırır.
 *
 * OpenLayers kontrollerini modüler ve özelleştirilmiş şekilde yönetir.
 */

// ============================================================
// YAPILANDIRMA SABİTLERİ
// ============================================================

/** ScaleLine kontrolü birimi */
const SCALE_UNITS = 'metric';

/** ScaleLine max genişlik (px) */
const SCALE_MAX_WIDTH = 150;

/** MousePosition koordinat formatı - ondalık basamak sayısı */
const COORDINATE_PRECISION = 5;

/** MousePosition DOM element ID'si */
const MOUSE_POSITION_ELEMENT_ID = 'mouse-position';

/** Attribution DOM element ID'si */
const ATTRIBUTION_ELEMENT_ID = 'map-attribution';

// ============================================================
// FONKSİYONLAR
// ============================================================

/**
 * Tüm özel harita kontrollerini haritaya ekler.
 * @param {ol.Map} map - Harita instance'ı
 */
export function addMapControls(map) {
    addScaleLineControl(map);
    addMousePositionControl(map);
    addAttributionControl(map);
    console.log('[Controls] Harita kontrolleri eklendi');
}

/**
 * Ölçek çizgisi kontrolünü ekler.
 * @param {ol.Map} map - Harita instance'ı
 */
function addScaleLineControl(map) {
    const scaleLine = new ol.control.ScaleLine({
        units: SCALE_UNITS,
        bar: false,
        steps: 4,
        text: true,
        minWidth: 64,
        maxWidth: SCALE_MAX_WIDTH,
        className: 'ol-scale-line custom-scale-line'
    });
    map.addControl(scaleLine);
}

/**
 * Fare pozisyon (koordinat) kontrolünü ekler.
 * Koordinatları WGS84 (lon/lat) formatında gösterir.
 * @param {ol.Map} map - Harita instance'ı
 */
function addMousePositionControl(map) {
    // Mouse position çıktı elemanı varsa ekle
    const targetElement = document.getElementById(MOUSE_POSITION_ELEMENT_ID);

    const mousePositionControl = new ol.control.MousePosition({
        coordinateFormat: ol.coordinate.createStringXY(COORDINATE_PRECISION),
        projection: 'EPSG:4326', // WGS84 - Lon/Lat
        className: 'custom-mouse-position',
        target: targetElement || undefined,
        placeholder: 'Koordinat yok'
    });

    map.addControl(mousePositionControl);
}

/**
 * Attribution kontrolünü özelleştirilmiş konuma ekler.
 * @param {ol.Map} map - Harita instance'ı
 */
function addAttributionControl(map) {
    const targetElement = document.getElementById(ATTRIBUTION_ELEMENT_ID);

    const attribution = new ol.control.Attribution({
        collapsible: true,
        collapsed: false,
        className: 'ol-attribution custom-attribution',
        target: targetElement || undefined
    });

    map.addControl(attribution);
}

/**
 * Zoom kontrolünü özelleştirilmiş stille ekler.
 * @param {ol.Map} map - Harita instance'ı
 */
export function addZoomControl(map) {
    const zoom = new ol.control.Zoom({
        className: 'ol-zoom custom-zoom',
        zoomInLabel: '+',
        zoomOutLabel: '−'
    });
    map.addControl(zoom);
}

/**
 * FullScreen kontrolünü ekler.
 * @param {ol.Map} map - Harita instance'ı
 */
export function addFullscreenControl(map) {
    const fullscreen = new ol.control.FullScreen({
        className: 'ol-full-screen custom-fullscreen'
    });
    map.addControl(fullscreen);
}
