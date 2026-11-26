const CACHE = "renewly-shell-v2";

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      let urls = [
        "/",
        "/add",
        "/settings",
        "/saved",
        "/subscription",
        "/icons/icon-192.png",
        "/icons/icon-512.png",
        "/icons/icon-maskable-512.png",
        "/icons/apple-touch-icon.png",
        "/manifest.webmanifest",
      ];
      try {
        const response = await fetch("/precache.json", { cache: "no-store" });
        if (response.ok) {
          const list = await response.json();
          if (Array.isArray(list) && list.every((item) => typeof item === "string")) urls = list;
        }
      } catch {
        /* use the short list */
      }
      await Promise.all(
        urls.map(async (url) => {
          try {
            const response = await fetch(url);
            if (response.ok) await cache.put(url, response);
          } catch {
            /* skip a missing file */
          }
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

function isHashedAsset(pathname) {
  return pathname.startsWith("/_next/static/") || pathname.startsWith("/icons/");
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/sw.js") return;

  if (isHashedAsset(url.pathname)) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        try {
          const fresh = await fetch(request);
          if (fresh.ok) {
            const cache = await caches.open(CACHE);
            cache.put(request, fresh.clone());
          }
          return fresh;
        } catch {
          return Response.error();
        }
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      try {
        const fresh = await fetch(request);
        if (fresh.ok) {
          const cache = await caches.open(CACHE);
          cache.put(request, fresh.clone());
        }
        return fresh;
      } catch {
        return (
          (await caches.match(request)) ||
          (request.mode === "navigate" ? await caches.match("/") : undefined) ||
          Response.error()
        );
      }
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of clients) {
        if ("focus" in client) {
          await client.focus();
          return;
        }
      }
      await self.clients.openWindow("/");
    })(),
  );
});

function isoToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function parseIso(value) {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function formatIso(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function daysBetween(from, to) {
  const a = parseIso(from);
  const b = parseIso(to);
  return Math.round(
    (Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) /
      86400000,
  );
}

function addDays(iso, days) {
  const date = parseIso(iso);
  date.setDate(date.getDate() + days);
  return formatIso(date);
}

function addMonths(iso, months) {
  const [y, m, d] = iso.split("-").map(Number);
  const target = new Date(y, m - 1 + months, 1);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return formatIso(new Date(target.getFullYear(), target.getMonth(), Math.min(d, last)));
}

function rollForward(iso, sub, today) {
  if (!iso || iso >= today) return iso;
  const every = Math.max(1, Math.floor(sub.customEvery) || 1);
  if (sub.cycle === "weekly") return addDays(iso, Math.ceil(daysBetween(iso, today) / 7) * 7);
  const monthly =
    sub.cycle === "monthly" ||
    sub.cycle === "yearly" ||
    (sub.cycle === "custom" && (sub.customUnit === "month" || sub.customUnit === "year"));
  if (monthly) {
    const step = sub.cycle === "monthly" ? 1 : sub.cycle === "yearly" ? 12 : sub.customUnit === "year" ? every * 12 : every;
    let date = iso;
    let steps = 0;
    while (date < today && steps < 480) {
      steps += 1;
      const next = addMonths(iso, step * steps);
      if (next <= date) break;
      date = next;
    }
    return date;
  }
  const period = sub.cycle === "custom" && sub.customUnit === "week" ? every * 7 : every;
  return addDays(iso, Math.ceil(daysBetween(iso, today) / period) * period);
}

function relative(iso, today) {
  const days = daysBetween(today, iso);
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days > 1 && days < 7) return `in ${days} days`;
  return iso;
}

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("renewly", 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains("kv")) request.result.createObjectStore("kv");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function checkAndNotify() {
  const db = await openDb();
  const snapshot = await new Promise((resolve, reject) => {
    const tx = db.transaction("kv", "readonly");
    const request = tx.objectStore("kv").get("snapshot");
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
  if (!snapshot?.enabled) {
    db.close();
    return;
  }
  const today = isoToday();
  const keys = new Set(snapshot.notifiedKeys || []);
  const fresh = [];
  const currency = snapshot.currency || "USD";
  for (const sub of snapshot.subs || []) {
    if (sub.status !== "active") continue;
    const renewal = rollForward(sub.nextRenewal, sub, today);
    const renewalDays = daysBetween(today, renewal);
    if (renewalDays >= 0 && renewalDays <= snapshot.leadDays) {
      const key = `${sub.id}:renewal:${renewal}`;
      if (!keys.has(key)) {
        const price = new Intl.NumberFormat("en-US", { style: "currency", currency }).format(sub.priceCents / 100);
        fresh.push({
          key,
          title: `${sub.name} renews ${relative(renewal, today)}`,
          body: `${price}. Open Renewly if you want to cancel before it charges.`,
        });
        keys.add(key);
      }
    }
    if (sub.trialEnds && sub.trialEnds !== renewal) {
      const trialDays = daysBetween(today, sub.trialEnds);
      if (trialDays >= 0 && trialDays <= snapshot.leadDays) {
        const key = `${sub.id}:trial:${sub.trialEnds}`;
        if (!keys.has(key)) {
          fresh.push({
            key,
            title: `${sub.name} trial ends ${relative(sub.trialEnds, today)}`,
            body: "Open Renewly before it turns into a charge.",
          });
          keys.add(key);
        }
      }
    }
  }
  for (const notice of fresh) {
    await self.registration.showNotification(notice.title, {
      body: notice.body,
      tag: notice.key,
      icon: "/icons/icon-192.png",
      badge: "/icons/favicon-32.png",
    });
  }
  if (fresh.length) {
    snapshot.notifiedKeys = [...keys].slice(-200);
    await new Promise((resolve, reject) => {
      const tx = db.transaction("kv", "readwrite");
      tx.objectStore("kv").put(snapshot, "snapshot");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
  db.close();
}

self.addEventListener("periodicsync", (event) => {
  if (event.tag === "renewly-check") event.waitUntil(checkAndNotify());
});
