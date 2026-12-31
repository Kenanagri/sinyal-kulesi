/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "registerSW.js",
    "revision": "1872c500de691dce40960bb85481de07"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "d01a0c7bf4f5df20931267cb3851a9a5"
  }, {
    "url": "pwa-512x512.png",
    "revision": "92399a05dd1e9cac83b0aab1d07dd83f"
  }, {
    "url": "pwa-192x192.png",
    "revision": "5ddc90523be7d1a9a8b8903a1ca19cc6"
  }, {
    "url": "index.html",
    "revision": "400a60acb75d44220b769015f4ada5a3"
  }, {
    "url": "icon.svg",
    "revision": "fa67b775c73a158306924887de598668"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "830e3c235690f8f15bdafa8646a61bcf"
  }, {
    "url": "src/assets/images/signal_tower_icon_1798713971551.jpg",
    "revision": "d78d9e8fd2e7f70196b93e0e9cdc9847"
  }, {
    "url": "src/assets/images/scrap_tower_backdrop_1798713971889.jpg",
    "revision": "1af7ca1b2803c26478e2c45ae7a01f7f"
  }, {
    "url": "src/assets/images/chassis_plate_texture_1798713972312.jpg",
    "revision": "a2305c23c447c0db43d40199c19b3909"
  }, {
    "url": "assets/index-DU7okAdl.css",
    "revision": null
  }, {
    "url": "assets/index-D72bXT_6.js",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "830e3c235690f8f15bdafa8646a61bcf"
  }, {
    "url": "icon.svg",
    "revision": "fa67b775c73a158306924887de598668"
  }, {
    "url": "pwa-192x192.png",
    "revision": "5ddc90523be7d1a9a8b8903a1ca19cc6"
  }, {
    "url": "pwa-512x512.png",
    "revision": "92399a05dd1e9cac83b0aab1d07dd83f"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "d01a0c7bf4f5df20931267cb3851a9a5"
  }, {
    "url": "manifest.webmanifest",
    "revision": "11f96e7f212a786d16e433ef24ffb572"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
