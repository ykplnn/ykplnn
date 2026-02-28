/**
 * layers.js
 * Harita katmanlarını (layers) oluşturur ve yönetir.
 *
 * Katmanlar:
 * - OSM (OpenStreetMap) - varsayılan açık harita
 * - Satellite (ESRI World Imagery) - uydu görüntüsü
 *
 * Future integration:
 * - GeoServer WMS katmanı eklenebilir
 * - PostGIS verilerinden WFS katmanı eklenebilir
 * - Tile cache (GeoWebCache) ile performans artırılabilir
 */

// ============================================================
// YAPILANDIRMA SABİTLERİ
// ============================================================

/** OSM tile URL şablonu */
const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

/** ESRI Satellite tile URL - ücretsiz, key gerektirmez */
const SATELLITE_TILE_URL =
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

/** ESRI attribution metni */
const ESRI_ATTRIBUTION =
    'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community';

/** OSM attribution metni */
const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> katkıda bulunanlar';

/** Layer isimleri - UI'da gösterilir */
const LAYER_NAMES = {
    OSM: 'OpenStreetMap',
    SATELLITE: 'Uydu Görüntüsü'
};

// ============================================================
// FONKSİYONLAR
// ============================================================

/**
 * OSM ve Satellite base layer'larını oluşturur.
 * @returns {{ osmLayer: ol.layer.Tile, satelliteLayer: ol.layer.Tile }}
 */
export function createBaseLayers() {
    // OpenStreetMap katmanı - varsayılan aktif
    const osmLayer = new ol.layer.Tile({
        source: new ol.source.OSM({
            attributions: OSM_ATTRIBUTION
        }),
        visible: true,
        title: LAYER_NAMES.OSM,
        type: 'base'
    });

    // ESRI Dünya Uydu Görüntüsü katmanı - varsayılan gizli
    const satelliteLayer = new ol.layer.Tile({
        source: new ol.source.XYZ({
            url: SATELLITE_TILE_URL,
            attributions: ESRI_ATTRIBUTION,
            maxZoom: 19
        }),
        visible: false,
        title: LAYER_NAMES.SATELLITE,
        type: 'base'
    });

    return { osmLayer, satelliteLayer };
}

/**
 * Aktif katmanı değiştirir (OSM <-> Satellite).
 * @param {ol.Map} map - Harita instance'ı
 * @param {'osm'|'satellite'} layerType - Gösterilecek katman tipi
 */
export function switchLayer(map, layerType) {
    const layers = map.getLayers().getArray();

    layers.forEach(layer => {
        if (!layer.get('type') || layer.get('type') !== 'base') return;
        const title = layer.get('title');

        if (layerType === 'osm') {
            layer.setVisible(title === LAYER_NAMES.OSM);
        } else if (layerType === 'satellite') {
            layer.setVisible(title === LAYER_NAMES.SATELLITE);
        }
    });

    console.log(`[Layers] Aktif katman değiştirildi: ${layerType}`);
}

/**
 * Haritaya yeni bir GeoJSON vektör katmanı ekler.
 * Future integration: GeoServer WFS veya PostGIS ile değiştirilebilir.
 *
 * @param {ol.Map} map - Harita instance'ı
 * @param {string} title - Katman başlığı
 * @returns {ol.layer.Vector} - Oluşturulan vektör katmanı
 */
export function createVectorLayer(map, title = 'Hobiler') {
    const vectorSource = new ol.source.Vector();
    const vectorLayer = new ol.layer.Vector({
        source: vectorSource,
        title: title,
        visible: true
    });

    map.addLayer(vectorLayer);
    console.log(`[Layers] Vektör katmanı oluşturuldu: ${title}`);
    return vectorLayer;
}
