/**
 * map-init.js
 * OpenLayers haritasını başlatır ve yapılandırır.
 *
 * Sorumluluklar:
 * - Harita örneği oluşturma
 * - Başlangıç görünümünü Türkiye olarak ayarlama
 * - Hakkari'ye animasyonlu zoom yapma
 */

import { createBaseLayers } from './layers.js';
import { addMapControls } from './controls.js';

// ============================================================
// YAPILANDIRMA SABİTLERİ
// ============================================================

/** Türkiye'nin yaklaşık merkezi - başlangıç görünümü */
const TURKEY_CENTER = ol.proj.fromLonLat([35.2433, 38.9637]);

/** Hakkari koordinatları ([lon, lat]) */
const HAKKARI_CENTER = ol.proj.fromLonLat([43.7351, 37.5744]);

/** Başlangıç zoom seviyesi - Türkiye görünümü */
const TURKEY_ZOOM = 6;

/** Hedef zoom seviyesi - Hakkari detay görünümü */
const HAKKARI_ZOOM = 13;

/** Hakkari'ye zoom animasyonu için bekleme süresi (ms) */
const ZOOM_DELAY_MS = 2000;

/** Zoom animasyonu süresi (ms) */
const ZOOM_DURATION_MS = 2500;

/** Harita DOM element ID'si */
const MAP_ELEMENT_ID = 'map';

// ============================================================
// MODÜL DEĞİŞKENLERİ
// ============================================================

/** Global harita instance'ı */
let mapInstance = null;

// ============================================================
// FONKSİYONLAR
// ============================================================

/**
 * OpenLayers haritasını oluşturur ve başlatır.
 * @returns {ol.Map} - Oluşturulan harita instance'ı
 */
export function initMap() {
    // Layer'ları oluştur
    const { osmLayer, satelliteLayer } = createBaseLayers();

    // Harita görünümünü tanımla - başlangıçta Türkiye
    const view = new ol.View({
        center: TURKEY_CENTER,
        zoom: TURKEY_ZOOM,
        minZoom: 3,
        maxZoom: 19,
        projection: 'EPSG:3857'
    });

    // Harita instance'ını oluştur
    mapInstance = new ol.Map({
        target: MAP_ELEMENT_ID,
        layers: [osmLayer, satelliteLayer],
        view: view,
        // Varsayılan kontrolleri temizle (özelleştirileceğiz)
        // ol.control.defaults.defaults() — OpenLayers 7+ yeni API (v6'da ol.control.defaults() idi)
        controls: ol.control.defaults.defaults({ attribution: false })
    });

    // Özel kontrolleri ekle
    addMapControls(mapInstance);

    // Harita yüklendikten sonra Hakkari'ye animasyonlu zoom
    scheduleHakkariZoom(view);

    console.log('[MapInit] Harita başarıyla başlatıldı');
    return mapInstance;
}

/**
 * Belirli bir süre bekleyip Hakkari'ye animasyonlu zoom yapar.
 * @param {ol.View} view - Harita görünümü
 */
function scheduleHakkariZoom(view) {
    setTimeout(() => {
        view.animate({
            center: HAKKARI_CENTER,
            zoom: HAKKARI_ZOOM,
            duration: ZOOM_DURATION_MS,
            easing: ol.easing.easeOut
        });
        console.log('[MapInit] Hakkari\'ye zoom animasyonu başlatıldı');
    }, ZOOM_DELAY_MS);
}

/**
 * Global harita instance'ını döndürür.
 * @returns {ol.Map|null} - Harita instance'ı
 */
export function getMap() {
    return mapInstance;
}

/**
 * Haritayı belirli bir koordinata animasyonlu olarak götürür.
 * @param {number[]} lonLat - [lon, lat] koordinat çifti
 * @param {number} zoom - Zoom seviyesi
 * @param {number} [duration=1000] - Animasyon süresi (ms)
 */
export function flyTo(lonLat, zoom, duration = 1000) {
    if (!mapInstance) return;
    mapInstance.getView().animate({
        center: ol.proj.fromLonLat(lonLat),
        zoom: zoom,
        duration: duration,
        easing: ol.easing.easeOut
    });
}
