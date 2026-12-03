var s = ($response && $response.body) || "";
if (typeof s !== "string" || s.indexOf("g1.ios.") === -1) {
  $done({});
} else {
  var SKU_MAP = {
    "g1.ios.20tb.m.v2": "com.google.Gmail.30tb.m",
    "g1.ios.30tb.ai.pro.m": "com.google.GoogleMobile.30tb.m",
    "g1.ios.30tb.m": "com.google.GoogleMobile.30tb.m",
    "g1.ios.2tb.ai.m": "com.google.chrome.ios.30tb.m",
    "g1.ios.2tb.ai.a": "com.google.Maps.30tb.m",
    "g1.ios.2tb.ai.y": "com.google.Maps.30tb.m",
    "g1.ios.100gb.m": "com.google.calendar.30tb.m",
    "g1.ios.2tb.m": "com.google.one.30tb.m"
  };
  var out = s.replace(
    /g1\.ios\.(?:30tb\.ai\.pro\.m|20tb\.m\.v2|30tb\.m|2tb\.ai\.[may]|100gb\.m|2tb\.m)(?![A-Za-z0-9._-])/g,
    function (sku) {
      return SKU_MAP[sku] || sku;
    }
  );
  $done(out !== s ? { body: out } : {});
}
