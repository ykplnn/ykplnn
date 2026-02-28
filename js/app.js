/**
 * app.js
 * Ana uygulama giriş noktası.
 * Tüm modülleri başlatır ve SPA özelliklerini yönetir.
 *
 * Sorumluluklar:
 * - Harita başlatma
 * - GeoJSON veri yükleme (DataService aracılığıyla)
 * - SPA navigasyonu (smooth scroll, active state)
 * - Scroll progress bar
 * - IntersectionObserver ile section reveal animasyonları
 * - Navbar davranışı
 */

import { initMap, flyTo } from './map/map-init.js';
import { switchLayer, createVectorLayer } from './map/layers.js';
import { addMarkersAnimated, initPopup, setupClickInteraction } from './map/interactions.js';
import { getHobiler } from './services/data-service.js';

// ============================================================
// YAPILANDIRMA SABİTLERİ
// ============================================================

/** Scroll progress bar DOM ID'si */
const PROGRESS_BAR_ID = 'scroll-progress';

/** Navbar DOM ID'si */
const NAVBAR_ID = 'navbar';

/** Navbar scrolled class'ı */
const NAVBAR_SCROLLED_CLASS = 'scrolled';

/** Scroll'da navbar'ın küçülme eşiği (px) */
const NAVBAR_SCROLL_THRESHOLD = 50;

/** Layer switcher buton ID'leri */
const OSM_BTN_ID = 'btn-osm';
const SATELLITE_BTN_ID = 'btn-satellite';
const ACTIVE_LAYER_CLASS = 'active';

/** IntersectionObserver eşiği - %15 görünür olunca tetikle */
const OBSERVER_THRESHOLD = 0.15;

// ============================================================
// SPA NAVIGASYON
// ============================================================

/**
 * Navbar link tıklamalarına smooth scroll ekler.
 */
function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            const targetEl = document.querySelector(targetId);
            if (targetEl) {
                targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });
}

/**
 * Scroll progress bar'ı günceller.
 */
function updateScrollProgress() {
    const progressBar = document.getElementById(PROGRESS_BAR_ID);
    if (!progressBar) return;

    const scrollTop = document.documentElement.scrollTop || document.body.scrollTop;
    const scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const scrollPercent = scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0;

    progressBar.style.width = `${scrollPercent}%`;
}

/**
 * Navbar scroll davranışını kurar.
 * Belirli eşiği aşınca 'scrolled' class'ı ekler.
 */
function initNavbarScrollBehavior() {
    const navbar = document.getElementById(NAVBAR_ID);
    if (!navbar) return;

    window.addEventListener('scroll', () => {
        if (window.scrollY > NAVBAR_SCROLL_THRESHOLD) {
            navbar.classList.add(NAVBAR_SCROLLED_CLASS);
        } else {
            navbar.classList.remove(NAVBAR_SCROLLED_CLASS);
        }
        updateScrollProgress();
    }, { passive: true });
}

/**
 * Aktif navbar linkini günceller (scroll pozisyonuna göre).
 */
function initActiveNavLink() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const id = entry.target.getAttribute('id');
                navLinks.forEach(link => {
                    link.classList.remove('active');
                    if (link.getAttribute('href') === `#${id}`) {
                        link.classList.add('active');
                    }
                });
            }
        });
    }, { threshold: 0.5 });

    sections.forEach(section => observer.observe(section));
}

// ============================================================
// SECTION REVEAL ANİMASYONLARI
// ============================================================

/**
 * IntersectionObserver ile section reveal animasyonlarını kurar.
 * .reveal class'ına sahip elementler görünür alana girince animate-in class'ı alır.
 */
function initRevealAnimations() {
    const revealElements = document.querySelectorAll('.reveal');

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-in');
                // Bir kez çalışsın, tekrar observe etme
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: OBSERVER_THRESHOLD });

    revealElements.forEach(el => observer.observe(el));
    console.log(`[App] ${revealElements.length} reveal animasyonu kuruldu`);
}

// ============================================================
// LAYER SWITCHER
// ============================================================

/**
 * Layer switcher butonlarına olay dinleyicileri ekler.
 * @param {ol.Map} map - Harita instance'ı
 */
function initLayerSwitcher(map) {
    const osmBtn = document.getElementById(OSM_BTN_ID);
    const satelliteBtn = document.getElementById(SATELLITE_BTN_ID);

    if (osmBtn) {
        osmBtn.addEventListener('click', () => {
            switchLayer(map, 'osm');
            osmBtn.classList.add(ACTIVE_LAYER_CLASS);
            if (satelliteBtn) satelliteBtn.classList.remove(ACTIVE_LAYER_CLASS);
        });
    }

    if (satelliteBtn) {
        satelliteBtn.addEventListener('click', () => {
            switchLayer(map, 'satellite');
            satelliteBtn.classList.add(ACTIVE_LAYER_CLASS);
            if (osmBtn) osmBtn.classList.remove(ACTIVE_LAYER_CLASS);
        });
    }
}

// ============================================================
// HARİTA BAŞLATMA
// ============================================================

/**
 * Haritayı ve tüm harita bileşenlerini başlatır.
 * GeoJSON verisini yükler ve marker'ları animasyonla ekler.
 */
async function initMapSection() {
    try {
        // Haritayı başlat
        const map = initMap();

        // Popup'ı başlat
        initPopup(map);

        // Tıklama etkileşimini kur
        setupClickInteraction(map);

        // Layer switcher'ı kur
        initLayerSwitcher(map);

        // Vektör katmanı oluştur (marker'lar için)
        const vectorLayer = createVectorLayer(map, 'Hobiler');

        // GeoJSON verisini yükle ve marker'ları ekle
        // Future integration:
        // Replace local GeoJSON with:
        // fetch("http://localhost:3000/api/hobiler")
        // or GeoServer WFS endpoint:
        // fetch("http://localhost:8080/geoserver/ows?service=WFS&...")
        const geojsonData = await getHobiler();
        addMarkersAnimated(vectorLayer, geojsonData);

        console.log('[App] Harita bölümü başarıyla başlatıldı');
    } catch (error) {
        console.error('[App] Harita başlatılırken hata:', error);
    }
}

// ============================================================
// MOBİL MENÜ
// ============================================================

/**
 * Mobil hamburger menü toggle'ı kurar.
 */
function initMobileMenu() {
    const hamburger = document.getElementById('hamburger');
    const navMenu = document.getElementById('nav-menu');

    if (hamburger && navMenu) {
        hamburger.addEventListener('click', () => {
            hamburger.classList.toggle('open');
            navMenu.classList.toggle('open');
        });

        // Menü linke tıklayınca kapat
        navMenu.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                hamburger.classList.remove('open');
                navMenu.classList.remove('open');
            });
        });
    }
}

// ============================================================
// UYGULAMA BAŞLATMA
// ============================================================

/**
 * Tüm uygulama modüllerini başlatır.
 * DOMContentLoaded eventinde çağrılır.
 */
async function init() {
    console.log('[App] Uygulama başlatılıyor...');

    // SPA özellikleri
    initSmoothScroll();
    initNavbarScrollBehavior();
    initActiveNavLink();
    initRevealAnimations();
    initMobileMenu();

    // Harita bölümü
    await initMapSection();

    console.log('[App] Uygulama başarıyla başlatıldı ✓');
}

// DOM yüklendiğinde başlat
document.addEventListener('DOMContentLoaded', init);
