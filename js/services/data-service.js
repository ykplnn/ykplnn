/**
 * data-service.js
 * Veri servisi - GeoJSON verilerini yönetir.
 *
 * Mimari Not: Bu servis, ileride aşağıdaki endpoint'lerle değiştirilebilir:
 * - Node.js REST API: fetch("http://localhost:3000/api/hobiler")
 * - GeoServer WFS:    fetch("http://localhost:8080/geoserver/ows?service=WFS&...")
 * - PostGIS Backend:  fetch("http://localhost:3000/api/postgis/hobiler")
 *
 * API-ready modüler yapı - tek satır değişikliğiyle backend entegrasyonu yapılabilir.
 */

// ============================================================
// YAPILANDIRMA SABİTLERİ
// ============================================================

/** Yerel GeoJSON dosya yolu */
const LOCAL_GEOJSON_PATH = './data/hobiler.geojson';

/**
 * Future integration: Backend API endpoint'i
 * const API_BASE_URL = 'http://localhost:3000/api';
 * const GEOSERVER_WFS_URL = 'http://localhost:8080/geoserver/ows';
 */

// ============================================================
// YARDIMCI FONKSİYONLAR
// ============================================================

/**
 * HTTP yanıtını kontrol eder. Hata varsa fırlatır.
 * @param {Response} response - fetch Response nesnesi
 * @returns {Response} - Başarılıysa aynı response
 * @throws {Error} - HTTP hatası varsa
 */
function checkResponse(response) {
  if (!response.ok) {
    throw new Error(`HTTP Hatası: ${response.status} - ${response.statusText}`);
  }
  return response;
}

// ============================================================
// ANA SERVİS FONKSİYONLARI
// ============================================================

/**
 * Hobi verilerini getirir.
 * Şu an yerel GeoJSON dosyasından okur.
 *
 * İleride değiştirilecek:
 * // Future integration:
 * // Replace local GeoJSON with:
 * // fetch("http://localhost:3000/api/hobiler")
 * // or GeoServer WFS endpoint:
 * // fetch(`${GEOSERVER_WFS_URL}?service=WFS&version=2.0.0&request=GetFeature&typeName=hobiler&outputFormat=application/json`)
 *
 * @returns {Promise<Object>} - GeoJSON FeatureCollection verisi
 */
export async function getHobiler() {
  try {
    const response = await fetch(LOCAL_GEOJSON_PATH);
    checkResponse(response);
    const data = await response.json();

    // Veri doğrulama
    if (!data || data.type !== 'FeatureCollection') {
      throw new Error('Geçersiz GeoJSON formatı: FeatureCollection bekleniyor.');
    }

    console.log(`[DataService] Hobi verisi yüklendi: ${data.features.length} özellik`);
    return data;

  } catch (error) {
    console.error('[DataService] Hobi verisi yüklenirken hata:', error.message);
    throw error;
  }
}

/**
 * Tek bir hobi özelliğini ID'ye göre getirir.
 *
 * // Future integration:
 * // fetch(`http://localhost:3000/api/hobiler/${id}`)
 *
 * @param {number} id - Hobi ID'si
 * @returns {Promise<Object|null>} - GeoJSON Feature veya null
 */
export async function getHobiById(id) {
  try {
    const collection = await getHobiler();
    const feature = collection.features.find(f => f.properties.id === id);
    return feature || null;
  } catch (error) {
    console.error(`[DataService] ID ${id} için hobi verisi alınamadı:`, error.message);
    throw error;
  }
}

/**
 * Kategoriye göre hobiler getirir.
 *
 * // Future integration:
 * // fetch(`http://localhost:3000/api/hobiler?category=${kategori}`)
 *
 * @param {string} kategori - Kategori filtresi (spor, doga, sanat)
 * @returns {Promise<Object>} - Filtrelenmiş GeoJSON FeatureCollection
 */
export async function getHobilerByKategori(kategori) {
  try {
    const collection = await getHobiler();
    const filtered = collection.features.filter(
      f => f.properties.category === kategori
    );
    return {
      ...collection,
      features: filtered
    };
  } catch (error) {
    console.error(`[DataService] Kategori "${kategori}" için filtre uygulanamadı:`, error.message);
    throw error;
  }
}

// Default export - birincil servis nesnesi
export default {
  getHobiler,
  getHobiById,
  getHobilerByKategori
};
