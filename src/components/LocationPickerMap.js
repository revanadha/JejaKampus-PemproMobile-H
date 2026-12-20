import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, Platform, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS, CAMPUS_LOCATIONS } from '../constants/theme';

const PICKER_LOCATIONS = CAMPUS_LOCATIONS.filter(loc => !loc.isDropOff);
const MAP_CENTER = [-7.9215, 112.598];

const buildHtml = () => `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"><\/script>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    html,body,#map { width:100%; height:100%; background:#0d1117; }
    .leaflet-tile { filter: brightness(0.75) saturate(0.8); }
    .leaflet-container { font-family: sans-serif; }
    .lp-hit { width:44px;height:44px;display:flex;align-items:center;justify-content:center;cursor:pointer; }
    .lp-pin { width:26px;height:26px;border-radius:50%;background:#388bfd;border:2px solid #ffffff;display:flex;align-items:center;justify-content:center;transition:transform .15s ease,background .15s ease; }
    .lp-pin span { width:8px;height:8px;border-radius:50%;background:#0d1117;opacity:.55; }
    .lp-pin.is-selected { background:#F59E0B;border-color:#ffffff;box-shadow:0 0 0 5px rgba(245,158,11,.35);transform:scale(1.25); }
    .lp-pin.is-selected span { background:#ffffff;opacity:1; }
    .leaflet-tooltip.lp-tip { background:#161b22;border:1px solid #30363d;color:#e6edf3;font-size:11px;font-weight:600;border-radius:8px;padding:4px 8px;box-shadow:none; }
    .leaflet-tooltip.lp-tip::before { display:none; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var LOCATIONS = ${JSON.stringify(PICKER_LOCATIONS.map(loc => ({ id: loc.id, name: loc.name, lat: loc.lat, lng: loc.lng })))};
    var selectedId = null;
    var markerById = {};
    var map = L.map('map', {
      zoomControl: false,
      attributionControl: false,
      dragging: false,
      touchZoom: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      boxZoom: false,
      keyboard: false
    }).setView(${JSON.stringify(MAP_CENTER)}, 16);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: 'OSM' }).addTo(map);

    function pinIcon(selected) {
      return L.divIcon({
        className: '',
        html: '<div class="lp-hit"><div class="lp-pin' + (selected ? ' is-selected' : '') + '"><span></span></div></div>',
        iconSize: [44, 44],
        iconAnchor: [22, 22]
      });
    }

    function post(msg) {
      var payload = JSON.stringify(msg);
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(payload);
      } else if (window.parent !== window) {
        window.parent.postMessage(payload, '*');
      }
    }

    function applySelection(id) {
      selectedId = id;
      LOCATIONS.forEach(function (loc) {
        var marker = markerById[loc.id];
        if (!marker) return;
        marker.setIcon(pinIcon(loc.id === selectedId));
        if (loc.id === selectedId) {
          marker.openTooltip();
        } else {
          marker.closeTooltip();
        }
      });
    }

    LOCATIONS.forEach(function (loc) {
      var marker = L.marker([loc.lat, loc.lng], { icon: pinIcon(false) }).addTo(map);
      marker.bindTooltip(loc.name, { className: 'lp-tip', direction: 'top', offset: [0, -26], opacity: 1 });
      marker.on('click', function () {
        applySelection(loc.id);
        post({ type: 'select', id: loc.id });
      });
      markerById[loc.id] = marker;
    });

    if (LOCATIONS.length) {
      map.fitBounds(L.latLngBounds(LOCATIONS.map(function (loc) { return [loc.lat, loc.lng]; })).pad(0.25));
    }

    function handleMessage(event) {
      try {
        var data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (data && data.type === 'select') applySelection(data.selectedId || null);
      } catch (err) {}
    }
    document.addEventListener('message', handleMessage);
    window.addEventListener('message', handleMessage);
  <\/script>
</body>
</html>`;

export default function LocationPickerMap({ selectedId, onSelect }) {
  const webViewRef = useRef(null);
  const iframeRef = useRef(null);
  const onSelectRef = useRef(onSelect);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  onSelectRef.current = onSelect;

  const html = useMemo(() => buildHtml(), []);

  const sendSelection = () => {
    const payload = JSON.stringify({ type: 'select', selectedId: selectedId || null });
    if (Platform.OS === 'web') {
      iframeRef.current?.contentWindow?.postMessage(payload, '*');
    } else {
      webViewRef.current?.postMessage(payload);
    }
  };

  const handleLoad = () => {
    setLoaded(true);
    sendSelection();
  };

  useEffect(() => {
    sendSelection();
  }, [selectedId]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const handleWebMessage = (event) => {
      if (iframeRef.current && event.source !== iframeRef.current.contentWindow) return;
      try {
        const data = JSON.parse(event.data);
        if (data?.type === 'select') onSelectRef.current?.(data.id);
      } catch (err) {}
    };
    window.addEventListener('message', handleWebMessage);
    return () => window.removeEventListener('message', handleWebMessage);
  }, []);

  const handleNativeMessage = (event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data?.type === 'select') onSelectRef.current?.(data.id);
    } catch (err) {}
  };

  if (failed) {
    return (
      <View style={styles.wrap}>
        <View style={styles.fallback}>
          <Text style={styles.fallbackText}>Peta tidak dapat dimuat. Pilih lokasi dari daftar di bawah.</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      {Platform.OS === 'web' ? (
        <iframe
          ref={iframeRef}
          srcDoc={html}
          onLoad={handleLoad}
          onError={() => setFailed(true)}
          title="Peta lokasi terakhir terlihat"
          style={{ border: 'none', width: '100%', height: '100%', backgroundColor: '#0d1117' }}
        />
      ) : (
        <WebView
          ref={webViewRef}
          source={{ html }}
          style={styles.web}
          javaScriptEnabled
          domStorageEnabled
          originWhitelist={['*']}
          onLoad={handleLoad}
          onMessage={handleNativeMessage}
          onError={() => setFailed(true)}
        />
      )}
      {!loaded && (
        <View style={styles.loadingOverlay} pointerEvents="none">
          <ActivityIndicator color={COLORS.primary} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    height: 200,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#0d1117',
  },
  web: {
    flex: 1,
    backgroundColor: '#0d1117',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.base,
    backgroundColor: COLORS.surfaceElevated,
  },
  fallbackText: {
    fontFamily: TYPOGRAPHY.fontFamily.regular,
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
});
