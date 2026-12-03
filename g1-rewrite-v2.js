(function () {
  var CONFIG_KEY = "g1.switch.config.v1";
  var LAST_KEY = "g1.switch.last.v1";
  var DEFAULT_TO = "com.google.Gmail.30tb.m";
  var DEFAULT_FROM = "g1.ios.20tb.m.v2";

  var body = ($response && $response.body) || "";
  if (typeof body !== "string" || body.indexOf("g1.ios.") === -1) {
    $done({});
    return;
  }

  function readStore(key) {
    try {
      if (typeof $persistentStore !== "undefined" && $persistentStore.read) return $persistentStore.read(key);
      if (typeof $prefs !== "undefined" && $prefs.valueForKey) return $prefs.valueForKey(key);
    } catch (e) {}
    return null;
  }

  function writeStore(key, val) {
    try {
      if (typeof $persistentStore !== "undefined" && $persistentStore.write) return $persistentStore.write(val, key);
      if (typeof $prefs !== "undefined" && $prefs.setValueForKey) return $prefs.setValueForKey(val, key);
    } catch (e) {}
    return false;
  }

  var cfg = { to: DEFAULT_TO, from: DEFAULT_FROM };
  try {
    var raw = readStore(CONFIG_KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed.to === "string" && parsed.to) cfg.to = parsed.to;
      if (parsed && typeof parsed.from === "string" && parsed.from) cfg.from = parsed.from;
    }
  } catch (e) {}

  var req = typeof $request === "object" && $request ? $request : {};
  var url = req.url || "";
  var shortUrl = url.replace(/^https:\/\/one\.google\.com/, "").slice(0, 80) || "/";
  var nowStr = new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC";

  var seenMap = {};
  var seenList = [];
  var scanRe = /g1\.ios\.[A-Za-z0-9._-]+/g;
  var m;
  while ((m = scanRe.exec(body)) !== null) {
    var clean = m[0].replace(/[._-]+$/, "");
    if (!seenMap[clean]) {
      seenMap[clean] = 1;
      seenList.push(clean);
      if (seenList.length >= 20) break;
    }
  }

  if (cfg.to === "off") {
    writeStore(
      LAST_KEY,
      JSON.stringify({ at: nowStr, url: shortUrl, from: cfg.from, to: "off", hits: 0, seen: seenList })
    );
    $done({});
    return;
  }

  var targetSku = cfg.to;
  if (targetSku === "auto") {
    var headers = req.headers || {};
    var ua = headers["User-Agent"] || headers["user-agent"] || "";
    if (!ua) {
      for (var k in headers) {
        if (k.toLowerCase() === "user-agent") {
          ua = String(headers[k] || "");
          break;
        }
      }
    }
    if (/CriOS\/|com\.google\.chrome\.ios/i.test(ua) || /[?&]utm_source=chrome\b/i.test(url)) {
      targetSku = "com.google.chrome.ios.30tb.m";
    } else if (/\bGSA\/|GoogleMobile/i.test(ua) || /[?&]utm_source=(?:gsa|google[_-]?app)\b/i.test(url)) {
      targetSku = "com.google.GoogleMobile.30tb.m";
    } else if (/\bGmail\b|com\.google\.Gmail/i.test(ua) || /[?&]utm_source=gmail\b/i.test(url)) {
      targetSku = "com.google.Gmail.30tb.m";
    } else if (/GoogleMaps|com\.google\.Maps/i.test(ua) || /[?&]utm_source=maps\b/i.test(url)) {
      targetSku = "com.google.Maps.30tb.m";
    } else if (/com\.google\.calendar/i.test(ua) || /[?&]utm_source=calendar\b/i.test(url)) {
      targetSku = "com.google.calendar.30tb.m";
    } else if (/GoogleOne|com\.google\.one/i.test(ua) || /[?&]utm_source=(?:g1|google[_-]?one)\b/i.test(url)) {
      targetSku = "com.google.one.30tb.m";
    } else {
      targetSku = DEFAULT_TO;
    }
  }

  function escRegex(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  var fromList =
    cfg.from === "both_ultra"
      ? ["g1.ios.30tb.ai.pro.m", "g1.ios.20tb.m.v2", "g1.ios.30tb.m"]
      : cfg.from === "g1.ios.30tb.ai.pro.m"
        ? ["g1.ios.30tb.ai.pro.m", "g1.ios.30tb.m"]
        : [cfg.from];

  var hasCandidate = false;
  for (var idx = 0; idx < fromList.length; idx++) {
    if (body.indexOf(fromList[idx]) !== -1) {
      hasCandidate = true;
      break;
    }
  }

  var hits = 0;
  var out = body;
  if (hasCandidate) {
    var re = new RegExp("(?:" + fromList.map(escRegex).join("|") + ")(?![A-Za-z0-9._-])", "g");
    out = body.replace(re, function () {
      hits++;
      return targetSku;
    });
  }

  writeStore(
    LAST_KEY,
    JSON.stringify({ at: nowStr, url: shortUrl, from: cfg.from, to: targetSku, hits: hits, seen: seenList })
  );

  $done(hits > 0 ? { body: out } : {});
})();
