/**
 * interactions.js
 * Harita etkileşimlerini yönetir: marker ekleme, popup gösterimi, animasyonlar.
 *
 * Sorumluluklar:
 * - Marker (Feature) oluşturma ve vektör katmanına ekleme
 * - Animasyonlu sıralı marker ekleme
 * - Tıklama etkileşimini kurma
 * - Modern popup gösterimi (fade-in animasyon)
 * - Custom SVG icon oluşturma
 *
 * Future integration:
 * - Marker verileri GeoServer WFS veya REST API'dan alınabilir
 * - Cluster layer ile binlerce marker yönetilebilir
 */

// ============================================================
// YAPILANDIRMA SABİTLERİ
// ============================================================

/** Markerlar arası animasyon gecikmesi (ms) */
const MARKER_STAGGER_DELAY_MS = 1000;

/** Marker scale animasyon süresi (ms) */
const MARKER_ANIMATION_DURATION_MS = 400;

/** Marker icon boyutu [genişlik, yükseklik] piksel */
const MARKER_ICON_SIZE = [44, 44];

/** Marker anchor (tutturma) noktası [x, y] - 0-1 arası oran */
const MARKER_ANCHOR = [0.5, 1.0];

/** Popup eleman ID'si */
const POPUP_ELEMENT_ID = 'map-popup';
const POPUP_TITLE_ID = 'popup-title';
const POPUP_CONTENT_ID = 'popup-content';
const POPUP_CLOSE_ID = 'popup-close';

// Kategori-renk eşleştirmesi
const CATEGORY_COLORS = {
    spor: '#f97316',      // turuncu - spor
    doga: '#22c55e',      // yeşil - doğa
    sanat: '#a855f7'      // mor - sanat
};

const DEFAULT_MARKER_COLOR = '#3b82f6';

// ============================================================
// MODÜL DEĞİŞKENLERİ
// ============================================================

/** Popup Overlay instance'ı */
let popupOverlay = null;

/** Seçili feature */
let selectedFeature = null;

// ============================================================
// ICON FONKSİYONLARI
// ============================================================

/**
 * Renkli pin şeklinde SVG data URL'i oluşturur.
 * @param {string} color - Hex renk kodu
 * @param {string} emoji - Emoji ikonu
 * @returns {string} - data:image/svg+xml URL'i
 */
function createMarkerIcon(color = DEFAULT_MARKER_COLOR, emoji = '📍') {
    const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="44" height="52" viewBox="0 0 44 52">
      <defs>
        <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="rgba(0,0,0,0.4)"/>
        </filter>
      </defs>
      <!-- Pin gövdesi -->
      <path d="M22 2 C11.5 2 3 10.5 3 21 C3 33 22 50 22 50 C22 50 41 33 41 21 C41 10.5 32.5 2 22 2Z"
            fill="${color}" filter="url(#shadow)"/>
      <!-- Beyaz iç daire -->
      <circle cx="22" cy="21" r="11" fill="white" opacity="0.9"/>
      <!-- Emoji -->
      <text x="22" y="26" font-size="13" text-anchor="middle" dominant-baseline="auto">${emoji}</text>
    </svg>
  `;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.trim());
}

/**
 * Feature için stil oluşturur.
 * @param {ol.Feature} feature - OpenLayers Feature
 * @param {number} scale - Ölçek faktörü (animasyon için)
 * @returns {ol.style.Style}
 */
function createFeatureStyle(feature, scale = 1) {
    const props = feature.getProperties();
    const color = CATEGORY_COLORS[props.category] || DEFAULT_MARKER_COLOR;
    const emoji = props.icon || '📍';
    const iconUrl = createMarkerIcon(color, emoji);

    return new ol.style.Style({
        image: new ol.style.Icon({
            src: iconUrl,
            scale: scale,
            anchor: MARKER_ANCHOR,
            anchorXUnits: 'fraction',
            anchorYUnits: 'fraction',
            size: MARKER_ICON_SIZE
        })
    });
}

// ============================================================
// MARKER FONKSİYONLARI
// ============================================================

/**
 * GeoJSON verisinden feature'lar oluşturur ve sırayla animasyonlu ekler.
 * Marker'lar başlangıçta görünmez, sonra scale animasyonuyla belirir.
 *
 * @param {ol.layer.Vector} vectorLayer - Hedef vektör katmanı
 * @param {Object} geojsonData - GeoJSON FeatureCollection nesnesi
 */
export function addMarkersAnimated(vectorLayer, geojsonData) {
    const source = vectorLayer.getSource();
    const format = new ol.format.GeoJSON();

    // GeoJSON'u OpenLayers Feature'larına dönüştür
    const features = format.readFeatures(geojsonData, {
        featureProjection: 'EPSG:3857',
        dataProjection: 'EPSG:4326'
    });

    console.log(`[Interactions] ${features.length} marker sırayla eklenecek`);

    // Her bir marker'ı MARKER_STAGGER_DELAY_MS arayla ekle
    features.forEach((feature, index) => {
        setTimeout(() => {
            animateMarkerIn(source, feature);
        }, index * MARKER_STAGGER_DELAY_MS);
    });
}

/**
 * Tek bir marker'ı scale animasyonuyla vektör kaynağına ekler.
 * @param {ol.source.Vector} source - Vektör kaynak
 * @param {ol.Feature} feature - Eklenecek feature
 */
function animateMarkerIn(source, feature) {
    // Başlangıçta küçük scale ile başla
    feature.setStyle(createFeatureStyle(feature, 0.01));
    source.addFeature(feature);

    // Scale animasyonu (0.01 -> 1.0)
    const startTime = Date.now();
    const animateScale = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / MARKER_ANIMATION_DURATION_MS, 1);

        // Ease-out cubic fonksiyonu
        const eased = 1 - Math.pow(1 - progress, 3);
        const scale = 0.01 + (0.99 * eased);

        feature.setStyle(createFeatureStyle(feature, scale));

        if (progress < 1) {
            requestAnimationFrame(animateScale);
        } else {
            feature.setStyle(createFeatureStyle(feature, 1)); // Final stil
            const name = feature.getProperties().name || 'Bilinmeyen';
            console.log(`[Interactions] Marker eklendi: ${name}`);
        }
    };

    requestAnimationFrame(animateScale);
}

// ============================================================
// POPUP FONKSİYONLARI
// ============================================================

/**
 * Popup overlay'ini oluşturur ve haritaya bağlar.
 * @param {ol.Map} map - Harita instance'ı
 * @returns {ol.Overlay} - Oluşturulan overlay
 */
export function initPopup(map) {
    const popupElement = document.getElementById(POPUP_ELEMENT_ID);

    if (!popupElement) {
        console.warn('[Interactions] Popup DOM elementi bulunamadı:', POPUP_ELEMENT_ID);
        return null;
    }

    // Popup overlay'ini oluştur
    popupOverlay = new ol.Overlay({
        element: popupElement,
        positioning: 'bottom-center',
        stopEvent: false,
        offset: [0, -10]
    });

    map.addOverlay(popupOverlay);

    // Kapatma butonuna olay dinleyicisi
    const closeBtn = document.getElementById(POPUP_CLOSE_ID);
    if (closeBtn) {
        closeBtn.addEventListener('click', closePopup);
    }

    console.log('[Interactions] Popup overlay oluşturuldu');
    return popupOverlay;
}

/**
 * Popup'ı kapatır.
 */
export function closePopup() {
    if (popupOverlay) {
        popupOverlay.setPosition(undefined);
    }

    const popupElement = document.getElementById(POPUP_ELEMENT_ID);
    if (popupElement) {
        popupElement.classList.remove('visible');
    }

    selectedFeature = null;
}

/**
 * Feature verisiyle popup'ı gösterir.
 * @param {ol.Coordinate} coordinate - Popup konumu (EPSG:3857)
 * @param {Object} properties - Feature özellikleri
 */
function showPopup(coordinate, properties) {
    if (!popupOverlay) return;

    // Popup içeriğini doldur
    const titleEl = document.getElementById(POPUP_TITLE_ID);
    const contentEl = document.getElementById(POPUP_CONTENT_ID);
    const popupElement = document.getElementById(POPUP_ELEMENT_ID);

    if (titleEl) {
        const color = CATEGORY_COLORS[properties.category] || DEFAULT_MARKER_COLOR;
        titleEl.innerHTML = `
      <span class="popup-icon" style="color: ${color}">${properties.icon || '📍'}</span>
      ${properties.name || 'Başlık yok'}
    `;
    }

    if (contentEl) {
        contentEl.textContent = properties.aciklama || '';
    }

    // Pozisyonu ayarla
    popupOverlay.setPosition(coordinate);

    // Fade-in animasyonu
    if (popupElement) {
        popupElement.classList.remove('visible');
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                popupElement.classList.add('visible');
            });
        });
    }
}

// ============================================================
// EĞLEŞİM (INTERACTION) FONKSİYONLARI
// ============================================================

/**
 * Haritada tıklama etkileşimini kurar.
 * Feature'a tıklanınca popup açar.
 * @param {ol.Map} map - Harita instance'ı
 */
export function setupClickInteraction(map) {
    map.on('click', (event) => {
        // Tıklanan koordinat
        const coordinate = event.coordinate;

        // En yakın feature'ı bul (5px tolerans)
        const feature = map.forEachFeatureAtPixel(event.pixel, f => f, {
            hitTolerance: 5
        });

        if (feature) {
            selectedFeature = feature;
            const properties = feature.getProperties();
            showPopup(coordinate, properties);
        } else {
            closePopup();
        }
    });

    // Cursor davranışı: feature üzerindeyken pointer
    map.on('pointermove', (event) => {
        if (event.dragging) return;
        const hasFeature = map.hasFeatureAtPixel(event.pixel, { hitTolerance: 5 });
        map.getTargetElement().style.cursor = hasFeature ? 'pointer' : '';
    });

    console.log('[Interactions] Tıklama etkileşimi kuruldu');
}
