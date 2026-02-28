/*
 * main.js — Web GIS v2
 * Tek dosya, ES6 modül YOK — file:// uyumlu
 *
 * Future integration:
 *   fetch("http://localhost:3000/api/hobiler")
 *   fetch("http://geoserver/ows?service=WFS&typeName=hobiler...")
 */

/* ── KOORDİNATLAR ─────────────────────────────────────── */
var HAKKARI = [43.7351, 37.5744];
var TURKEY = [35.2433, 38.9637];
var CSB_COORDS = [43.745003, 37.568239]; // Hakkari ÇŞB İl Müdürlüğü
var CSB_SITE = 'https://hakkari.csb.gov.tr/';

var ZOOM_TURKEY = 6;
var ZOOM_HAKKARI = 13;
var ZOOM_DELAY = 2000;
var ZOOM_DUR = 2500;
var MARKER_STEP = 0;      // marker'lar arası gecikme (senkronize olması için 0 yapıldı)
var SAT_MAX_ZOOM = 18;    // uydu tile sınırı

/* ── GeoJSON (ileride fetch ile API'dan alınacak) ────── */
var HOBILER = {
    "type": "FeatureCollection",
    "features": [
        {
            "type": "Feature",
            "properties": {
                "id": 1,
                "ad": "Futbol Sahası",
                "kategori": "Spor",
                "aciklama": "Hafta sonları maç yaptığımız saha.",
                "emoji": "⚽"
            },
            "geometry": {
                "type": "Point",
                "coordinates": [43.739578, 37.565267]
            }
        },
        {
            "type": "Feature",
            "properties": {
                "id": 2,
                "ad": "Cilo Dağları Kamp Alanı",
                "kategori": "Doğa",
                "aciklama": "Yaz aylarında çadır kurup doğayla iç içe olmak için harika bir yer.",
                "emoji": "🏕️"
            },
            "geometry": {
                "type": "Point",
                "coordinates": [43.9800, 37.5400]
            }
        },
        {
            "type": "Feature",
            "properties": {
                "id": 3,
                "ad": "Fotoğraf Noktası",
                "kategori": "Sanat",
                "aciklama": "Hakkari'nin eşsiz manzaralarından birini fotoğrafladığım yer.",
                "emoji": "📷"
            },
            "geometry": {
                "type": "Point",
                "coordinates": [43.798222, 37.501383]
            }
        },
        {
            "type": "Feature",
            "properties": {
                "id": 4,
                "ad": "Hakkari Çevre, Şehircilik ve İklim Değişikliği İl Müdürlüğü",
                "kategori": "İş",
                "aciklama": "2023 yılından bu yana Harita Mühendisi olarak görev yaptığım kurum.",
                "emoji": "🏢"
            },
            "geometry": {
                "type": "Point",
                "coordinates": [43.745003, 37.568239]
            }
        }
    ]
};

var CAT_COLORS = { 'Spor': '#fb923c', 'Doğa': '#34d399', 'Sanat': '#c084fc', 'İş': '#6366f1' };

/* ── SVG MARKER ──────────────────────────────────────── */
function markerSVG(kategori, emoji) {
    var bg = CAT_COLORS[kategori] || '#6366f1'; // Default indigo

    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
        '<svg width="36" height="42" viewBox="0 0 36 42" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="M18 0C8.06 0 0 8.06 0 18c0 13.5 18 24 18 24s18-10.5 18-24C36 8.06 27.94 0 18 0z" fill="' + bg + '"/>' +
        '<circle cx="18" cy="18" r="12" fill="white"/>' +
        '<text x="18" y="23" font-size="14" text-anchor="middle">' + emoji + '</text>' +
        '</svg>'
    );
}
function markerStyle(feature, scale) {
    var p = feature.getProperties();
    return new ol.style.Style({
        image: new ol.style.Icon({
            src: markerSVG(p.kategori, p.emoji || '📍'),
            scale: scale || 1,
            anchor: [0.5, 1], anchorXUnits: 'fraction', anchorYUnits: 'fraction'
        })
    });
}

/* ── POPUP ───────────────────────────────────────────── */
var popup = null;
function initPopup(map) {
    popup = new ol.Overlay({
        element: document.getElementById('map-popup'),
        positioning: 'bottom-center', stopEvent: true, offset: [0, -8]
    });
    map.addOverlay(popup);
    document.getElementById('popup-close').addEventListener('click', closePopup);
}
function openPopup(coord, props) {
    var clr = CAT_COLORS[props.kategori] || '#6366f1';
    document.getElementById('popup-title').innerHTML =
        '<span style="color:' + clr + ';font-size:1.1rem">' + (props.emoji || '📍') + '</span> ' + (props.ad || '');
    document.getElementById('popup-content').textContent = props.aciklama || '';
    popup.setPosition(coord);
    var el = document.getElementById('map-popup');
    el.classList.remove('visible');
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('visible'); }); });
}
function closePopup() {
    if (popup) popup.setPosition(undefined);
    var el = document.getElementById('map-popup');
    if (el) el.classList.remove('visible');
}

/* ── MARKER ANİMASYON ──────────────────────────────── */
function addMarkers(source, geojson) {
    var fmt = new ol.format.GeoJSON();
    var feats = fmt.readFeatures(geojson, { featureProjection: 'EPSG:3857', dataProjection: 'EPSG:4326' });
    feats.forEach(function (f, i) {
        setTimeout(function () {
            f.setStyle(markerStyle(f, 0.01));
            source.addFeature(f);
            var t0 = Date.now(), dur = 360;
            (function tick() {
                var p = Math.min((Date.now() - t0) / dur, 1);
                var e = 1 - Math.pow(1 - p, 3);
                f.setStyle(markerStyle(f, 0.01 + 0.99 * e));
                if (p < 1) requestAnimationFrame(tick);
                else f.setStyle(markerStyle(f, 1));
            })();
        }, i * MARKER_STEP);
    });
}

/* ── ANA HARİTA ─────────────────────────────────────── */
var heroMap = null;
var heroVectorSource = null;

function initHeroMap() {
    var osmLayer = new ol.layer.Tile({
        source: new ol.source.OSM(), visible: true, title: 'osm', type: 'base'
    });
    var satLayer = new ol.layer.Tile({
        source: new ol.source.XYZ({
            url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
            maxZoom: SAT_MAX_ZOOM,
            attributions: 'Tiles &copy; Esri'
        }),
        visible: false, title: 'satellite', type: 'base',
        maxZoom: SAT_MAX_ZOOM
    });

    heroVectorSource = new ol.source.Vector();
    var vLayer = new ol.layer.Vector({ source: heroVectorSource });

    heroMap = new ol.Map({
        target: 'hero-map',
        layers: [osmLayer, satLayer, vLayer],
        view: new ol.View({ center: ol.proj.fromLonLat(TURKEY), zoom: ZOOM_TURKEY, minZoom: 4, maxZoom: 19 }),
        controls: ol.control.defaults.defaults({ attribution: true }).extend([
            new ol.control.ScaleLine({ units: 'metric', maxWidth: 120 }),
            new ol.control.MousePosition({
                coordinateFormat: ol.coordinate.createStringXY(5),
                projection: 'EPSG:4326',
                target: document.getElementById('mouse-position'),
                placeholder: '—'
            })
        ])
    });

    /* Sağ scroll-track üzerinden wheel eventini haritaya geçirmeme (sayfa kaydırılır) */
    var scrollTrack = document.querySelector('.hero-scroll-track');
    if (scrollTrack) {
        scrollTrack.addEventListener('wheel', function (e) { e.stopPropagation(); }, { passive: true });
        scrollTrack.addEventListener('touchmove', function (e) { e.stopPropagation(); }, { passive: true });
    }

    initPopup(heroMap);

    /* Tıklama */
    heroMap.on('click', function (evt) {
        var f = heroMap.forEachFeatureAtPixel(evt.pixel, function (x) { return x; }, { hitTolerance: 6 });
        if (f) openPopup(evt.coordinate, f.getProperties());
        else closePopup();
    });
    heroMap.on('pointermove', function (evt) {
        if (evt.dragging) return;
        heroMap.getTargetElement().style.cursor =
            heroMap.hasFeatureAtPixel(evt.pixel, { hitTolerance: 6 }) ? 'pointer' : '';
    });

    /* Uydu max zoom: geçilince OSM'e dön / uyarı */
    heroMap.getView().on('change:resolution', function () {
        if (satLayer.getVisible()) {
            var zoom = heroMap.getView().getZoom();
            if (zoom > SAT_MAX_ZOOM) heroMap.getView().setZoom(SAT_MAX_ZOOM);
        }
    });

    /* Layer switcher */
    document.getElementById('btn-osm').addEventListener('click', function () {
        osmLayer.setVisible(true); satLayer.setVisible(false);
        document.getElementById('btn-osm').classList.add('active');
        document.getElementById('btn-satellite').classList.remove('active');
    });
    document.getElementById('btn-satellite').addEventListener('click', function () {
        /* Uydu seçilince mevcut zoom'u kontrol et */
        var v = heroMap.getView();
        if (v.getZoom() > SAT_MAX_ZOOM) v.setZoom(SAT_MAX_ZOOM);
        osmLayer.setVisible(false); satLayer.setVisible(true);
        document.getElementById('btn-satellite').classList.add('active');
        document.getElementById('btn-osm').classList.remove('active');
    });

    /* Hakkari zoom + marker */
    setTimeout(function () {
        heroMap.getView().animate({
            center: ol.proj.fromLonLat(HAKKARI), zoom: ZOOM_HAKKARI,
            duration: ZOOM_DUR, easing: ol.easing.easeOut
        });
        setTimeout(function () { addMarkers(heroVectorSource, HOBILER); }, ZOOM_DUR);
    }, ZOOM_DELAY);
}

/* ── HOBİ KARTI TIKLAMA → HARİTA FLY ─────────────── */
function bindHobbyCards() {
    document.querySelectorAll('.hobby-card[data-id]').forEach(function (card) {
        card.addEventListener('click', function () {
            var id = parseInt(card.dataset.id);
            var feat = HOBILER.features.find(function (f) { return f.properties.id === id; });
            if (!feat || !heroMap) return;

            /* 1) Hero bölümüne scroll */
            document.getElementById('hero').scrollIntoView({ behavior: 'smooth', block: 'start' });

            /* 2) Bekle scroll bitsин, sonra fly */
            setTimeout(function () {
                var coord = ol.proj.fromLonLat(feat.geometry.coordinates);
                heroMap.getView().animate({ center: coord, zoom: 15, duration: 900, easing: ol.easing.easeOut });
                setTimeout(function () { openPopup(coord, feat.properties); }, 950);
            }, 500);
        });
    });
}

/* ── İLETİŞİM HARİTASI (CSB) ────────────────────── */
function initContactMap() {
    var marker = new ol.Feature({ geometry: new ol.geom.Point(ol.proj.fromLonLat(CSB_COORDS)) });
    marker.setStyle(new ol.style.Style({
        image: new ol.style.Circle({
            radius: 11,
            fill: new ol.style.Fill({ color: 'rgba(99,102,241,.85)' }),
            stroke: new ol.style.Stroke({ color: '#fff', width: 2.5 })
        })
    }));

    /* Pulse ring */
    var pulseEl = null;

    var cpEl = document.createElement('div');
    cpEl.style.cssText =
        'background:rgba(11,16,32,.97);border:1px solid rgba(99,102,241,.35);border-radius:14px;'
        + 'padding:11px 15px;min-width:210px;font-family:Inter,sans-serif;font-size:13px;color:#f0f4ff;'
        + 'opacity:0;transform:translateX(-50%) translateY(6px);pointer-events:none;'
        + 'transition:opacity .25s,transform .25s;box-shadow:0 10px 32px rgba(0,0,0,.55);backdrop-filter:blur(14px);';
    cpEl.innerHTML =
        '<div style="font-weight:700;margin-bottom:7px;display:flex;align-items:center;gap:6px">'
        + '<span>🏢</span> Hakkari ÇŞB İl Müdürlüğü</div>'
        + '<div style="color:#94a3b8;line-height:1.7;font-size:12px">'
        + '<div>📧 <a href="mailto:yektakaplann@gmail.com" style="color:#818cf8">yektakaplann@gmail.com</a></div>'
        + '<div>💻 <a href="https://github.com/ykplnn" target="_blank" style="color:#818cf8">github.com/ykplnn ↗</a></div>'
        + '<div>🌐 <a href="' + CSB_SITE + '" target="_blank" style="color:#818cf8">hakkari.csb.gov.tr ↗</a></div>'
        + '</div>';

    var cpOverlay = new ol.Overlay({ element: cpEl, positioning: 'bottom-center', stopEvent: false, offset: [0, -14] });

    var cmap = new ol.Map({
        target: 'contact-map',
        layers: [
            new ol.layer.Tile({
                source: new ol.source.XYZ({
                    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
                    attributions: 'Tiles &copy; Esri'
                })
            }),
            new ol.layer.Vector({ source: new ol.source.Vector({ features: [marker] }) })
        ],
        view: new ol.View({ center: ol.proj.fromLonLat(CSB_COORDS), zoom: 16, maxZoom: 18 }),
        controls: ol.control.defaults.defaults({ attribution: false, zoom: false })
    });
    cmap.addOverlay(cpOverlay);

    cmap.on('click', function (evt) {
        var f = cmap.forEachFeatureAtPixel(evt.pixel, function (x) { return x; });
        if (f) {
            cpOverlay.setPosition(evt.coordinate);
            cpEl.style.opacity = '1'; cpEl.style.pointerEvents = 'auto'; cpEl.style.transform = 'translateX(-50%) translateY(0)';
        } else {
            cpEl.style.opacity = '0'; cpEl.style.pointerEvents = 'none'; cpEl.style.transform = 'translateX(-50%) translateY(6px)';
        }
    });
    cmap.on('pointermove', function (evt) {
        cmap.getTargetElement().style.cursor = cmap.hasFeatureAtPixel(evt.pixel) ? 'pointer' : '';
    });
}

/* ── SPA (Navbar, Scroll, Reveal, Hamburger) ────── */
function initSPA() {
    /* Progress bar */
    window.addEventListener('scroll', function () {
        var sh = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        document.getElementById('scroll-progress').style.width = (sh > 0 ? window.scrollY / sh * 100 : 0) + '%';
        document.getElementById('navbar').classList.toggle('scrolled', window.scrollY > 40);
    }, { passive: true });

    /* Active link (Scroll Spy - En yüksek görünürlük oranına göre) */
    var secs = document.querySelectorAll('section[id]');
    var links = document.querySelectorAll('.nav-link');
    var sectionRatios = {};

    var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
            sectionRatios[e.target.id] = e.intersectionRatio;
        });

        var maxRatio = 0;
        var activeId = null;

        for (var id in sectionRatios) {
            if (sectionRatios[id] > maxRatio) {
                maxRatio = sectionRatios[id];
                activeId = id;
            }
        }

        // Sadece makul bir görünürlük varsa (örn > 10%) vurgula
        if (activeId && maxRatio > 0.1) {
            links.forEach(function (l) {
                l.classList.toggle('active', l.getAttribute('href') === '#' + activeId);
            });
        } else {
            // Hero bölgesi veya çok düşük görünürlükte vurguyu kaldır
            links.forEach(function (l) { l.classList.remove('active'); });
        }
    }, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0] });
    secs.forEach(function (s) { io.observe(s); });

    /* Reveal */
    var ro = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } });
    }, { threshold: 0.1 });
    document.querySelectorAll('.reveal').forEach(function (el) { ro.observe(el); });

    /* Smooth scroll */
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
        a.addEventListener('click', function (e) {
            var t = document.querySelector(this.getAttribute('href'));
            if (t) { e.preventDefault(); t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
        });
    });

    /* Hamburger */
    var hbg = document.getElementById('hamburger');
    var nmn = document.getElementById('nav-menu');
    if (hbg && nmn) {
        hbg.addEventListener('click', function () { hbg.classList.toggle('open'); nmn.classList.toggle('open'); });
        nmn.querySelectorAll('.nav-link').forEach(function (l) {
            l.addEventListener('click', function () { hbg.classList.remove('open'); nmn.classList.remove('open'); });
        });
    }

    /* Profil kartı scroll button */
    var scrollBtn = document.getElementById('scroll-to-about');
    if (scrollBtn) {
        scrollBtn.addEventListener('click', function () {
            document.getElementById('hakkimda').scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    }

    /* Profil kartı dinamik yıl hesabı (mevcut yıl - 2023) */
    var expEl = document.getElementById('exp-years');
    if (expEl) {
        var startYear = 2023;
        var currentYear = new Date().getFullYear();
        var yearsOfExp = currentYear - startYear;
        // Eğer bir şekilde 0 çıkarsa en az 1 yazsın
        expEl.innerText = yearsOfExp > 0 ? yearsOfExp : 1;
    }
}

/* ── BAŞLAT ──────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', function () {
    initSPA();
    initHeroMap();
    initContactMap();
    bindHobbyCards();
    console.log('[App] Web GIS v2 başlatıldı ✓');
});
