
// ======================================
// GREEN VISION AI - OFFLINE CACHE
// ======================================

const CACHE_NAME = "green-vision-ai-v6";

// Các tài nguyên cần lưu ngoại tuyến
const APP_FILES = [
    "./",
    "./index.html",
    "./manifest.json",

    "./css/style.css",

    "./js/app.js",
    "./js/ai.js",
    "./js/camera.js",
    "./js/history.js",

    "./vendor/tf.min.js",
    "./vendor/teachablemachine-image.min.js",

    "./model/waste/model.json",
    "./model/waste/metadata.json",
    "./model/waste/weights.bin",

    "./assets/images/LHP.png",
    "./assets/icons/icon-192.png",
    "./assets/icons/icon-512.png"
];

// Cài đặt
self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => {
            return cache.addAll(APP_FILES);
        })
    );

    self.skipWaiting();
});

// Kích hoạt
self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys().then(keys => {
            return Promise.all(
                keys
                    .filter(key =>
                        key.startsWith("green-vision-ai-") &&
                        key !== CACHE_NAME
                    )
                    .map(key => caches.delete(key))
            );
        }).then(() => {
            return self.clients.claim();
        })
    );
});

// Truy xuất tài nguyên
self.addEventListener("fetch", event => {

    if (event.request.method !== "GET") return;

    const url = new URL(event.request.url);

    if (url.origin !== self.location.origin) return;

    // HTML, CSS, JavaScript: ưu tiên phiên bản mới
    const isAppFile =
        event.request.mode === "navigate" ||
        /\.(html|css|js)$/i.test(url.pathname);

    if (isAppFile) {

        event.respondWith(
            (async () => {

                const cache = await caches.open(CACHE_NAME);

                try {

                    const response = await fetch(
                        event.request,
                        { cache: "no-store" }
                    );

                    if (response.ok) {
                        await cache.put(
                            event.request,
                            response.clone()
                        );
                    }

                    return response;

                } catch (error) {

                    const cached = await cache.match(event.request);

                    if (cached) {
                        return cached;
                    }

                    throw error;
                }

            })()
        );

        return;
    }

    // Mô hình AI, thư viện và hình ảnh: ưu tiên cache
    event.respondWith(
        caches.match(event.request).then(cached => {

            if (cached) {
                return cached;
            }

            return fetch(event.request);

        })
    );
});
