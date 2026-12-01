import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Platform,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../config/supabase';
import { getReports } from '../../services/reportService';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS, CAMPUS_LOCATIONS } from '../../constants/theme';

const INITIAL_LAT = -7.9215;
const INITIAL_LNG = 112.5980;

export default function MapScreen({ navigation }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');
  const webViewRef = useRef(null);

  const fetchReports = async () => {
    try {
      const { data, error } = await getReports({ status: 'active' });
      if (!error && data) {
        setReports(data.map(d => ({
          ...d,
          locationId: d.location_id,
          locationName: d.location_name,
        })));
      } else {
        // Fallback jika via supabase query langsung
        const { data: directData } = await supabase
          .from('reports')
          .select('*')
          .eq('status', 'active');
        if (directData) {
          setReports(directData.map(d => ({
            ...d,
            locationId: d.location_id,
            locationName: d.location_name,
          })));
        }
      }
    } catch (e) {
      console.warn('[MapScreen] fetchReports error:', e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
    
    const channel = supabase.channel('public:reports_map')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, () => {
         fetchReports();
      })
      .subscribe();
      
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const filteredReports = reports.filter(r => activeFilter === 'all' || r.type === activeFilter);

  const getLocationCoords = (locationId) => {
    const loc = CAMPUS_LOCATIONS.find(l => l.id === locationId);
    if (!loc) return null;
    return { latitude: loc.lat, longitude: loc.lng };
  };

  const campusMarkersData = CAMPUS_LOCATIONS.map(loc => ({
    lat: loc.lat, lng: loc.lng, name: loc.name, isDropOff: loc.isDropOff, type: 'campus',
  }));

  const reportMarkersData = filteredReports.map((report, idx) => {
    const coords = getLocationCoords(report.locationId);
    if (!coords) return null;
    // Berikan sedikit offset radial (~10 meter) agar tidak saling menumpuk persis di titik gedung
    const angle = (idx * (2 * Math.PI)) / Math.max(filteredReports.length, 1);
    const offset = 0.00014;
    return {
      lat: coords.latitude + Math.sin(angle) * offset,
      lng: coords.longitude + Math.cos(angle) * offset,
      title: report.title,
      location: report.locationName,
      type: report.type,
      id: report.id,
    };
  }).filter(Boolean);

  const initialDataJson = JSON.stringify({
    campusMarkers: campusMarkersData,
    reportMarkers: reportMarkersData,
  });

  // Kirim data terupdate ke WebView menggunakan injectJavaScript (paling andal di Android & iOS)
  useEffect(() => {
    if (webViewRef.current && !loading) {
      const payload = JSON.stringify({ campusMarkers: campusMarkersData, reportMarkers: reportMarkersData });
      const jsCode = `if (window.updateMapData) { window.updateMapData(${payload}); } true;`;
      webViewRef.current.injectJavaScript?.(jsCode);
    }
  }, [filteredReports, loading]);

  const mapHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no"/>
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"><\/script>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    html,body,#map { width:100%; height:100%; background:#0d1117; }
    .leaflet-tile { filter: brightness(0.85) saturate(0.9); }
    .cp { width:28px;height:28px;border-radius:50%;background:#388bfd;border:2px solid white;display:flex;align-items:center;justify-content:center;font-size:13px;box-shadow:0 2px 4px rgba(0,0,0,0.3); }
    .dp { background:#f59e0b; }
    .lp { width:34px;height:34px;border-radius:50%;background:#ef4444;border:3px solid white;display:flex;align-items:center;justify-content:center;font-size:15px;box-shadow:0 3px 6px rgba(0,0,0,0.4);animation:pulse 2s infinite; }
    .fp { width:34px;height:34px;border-radius:50%;background:#10b981;border:3px solid white;display:flex;align-items:center;justify-content:center;font-size:15px;box-shadow:0 3px 6px rgba(0,0,0,0.4); }
    .pb { background:#18181b;border:1px solid #3f3f46;border-radius:12px;padding:12px;min-width:170px;color:white;font-family:-apple-system,BlinkMacSystemFont,sans-serif; }
    .pt { display:inline-block;padding:3px 10px;border-radius:20px;font-size:10px;font-weight:bold;margin-bottom:6px;color:#fff; }
    .pti { font-size:14px;font-weight:600;color:#f4f4f5;margin-bottom:4px;line-height:1.3; }
    .pl { font-size:12px;color:#a1a1aa;margin-top:2px; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    const map = L.map('map',{zoomControl:true}).setView([-7.9215,112.5980],17);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'OSM',maxZoom:19}).addTo(map);
    let cl=L.layerGroup().addTo(map), rl=L.layerGroup().addTo(map);
    function mi(html){return L.divIcon({html,className:'',iconSize:[34,34],iconAnchor:[17,17]});}
    
    function update(d){
      if(!d)return;
      cl.clearLayers(); rl.clearLayers();
      (d.campusMarkers||[]).forEach(m=>{
        const ic=mi('<div class="cp'+(m.isDropOff?' dp':'')+'">'+(m.isDropOff?'🛡':'🏛')+'</div>');
        L.marker([m.lat,m.lng],{icon:ic}).bindPopup('<div class="pb"><div class="pti">'+m.name+'</div></div>').addTo(cl);
      });
      (d.reportMarkers||[]).forEach(m=>{
        const lost=m.type==='lost';
        const ic=mi('<div class="'+(lost?'lp':'fp')+'">'+(lost?'🔍':'✅')+'</div>');
        const pc=lost?'#ef4444':'#10b981';
        const pop='<div class="pb"><span class="pt" style="background:'+pc+'">'+(lost?'BARANG HILANG':'BARANG DITEMUKAN')+'</span><div class="pti">'+m.title+'</div><div class="pl">📍 '+(m.location||'')+'</div></div>';
        L.marker([m.lat,m.lng],{icon:ic,zIndexOffset:1000}).bindPopup(pop).addTo(rl);
      });
    }
    
    window.updateMapData = update;
    update(${initialDataJson});

    function handle(e){
      try{
        const d=typeof e.data==='string'?JSON.parse(e.data):e.data;
        update(d);
      }catch(e){}
    }
    document.addEventListener('message',handle);
    window.addEventListener('message',handle);
  <\/script>
</body>
</html>`;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🗺 Peta Lokasi</Text>
        <Text style={styles.subtitle}>Titik barang hilang & ditemukan di kampus UMM</Text>
      </View>
      <View style={styles.filterRow}>
        {[
          { id: 'all', label: 'Semua', color: COLORS.primary },
          { id: 'lost', label: '🔴 Hilang', color: COLORS.lost },
          { id: 'found', label: '🟢 Ditemukan', color: COLORS.found },
        ].map(f => (
          <TouchableOpacity
            key={f.id}
            style={[styles.filterBtn, activeFilter === f.id && { backgroundColor: f.color, borderColor: f.color }]}
            onPress={() => setActiveFilter(f.id)}
          >
            <Text style={[styles.filterText, activeFilter === f.id && { color: 'white' }]}>{f.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Memuat peta...</Text>
        </View>
      ) : Platform.OS === 'web' ? (
        <iframe
          ref={webViewRef}
          srcDoc={mapHtml}
          style={{ border: 'none', width: '100%', height: '100%', flex: 1, backgroundColor: '#0d1117' }}
          title="OpenStreetMap"
        />
      ) : (
        <WebView
          ref={webViewRef}
          source={{ html: mapHtml }}
          style={styles.map}
          javaScriptEnabled
          domStorageEnabled
          onLoad={() => {
            const payload = JSON.stringify({ campusMarkers: campusMarkersData, reportMarkers: reportMarkersData });
            webViewRef.current?.injectJavaScript?.(`if(window.updateMapData) window.updateMapData(${payload}); true;`);
          }}
        />
      )}
      <View style={styles.legend}>
        <LegendItem color={COLORS.lost} label="Hilang" />
        <LegendItem color={COLORS.found} label="Ditemukan" />
        <LegendItem color={COLORS.accent} label="Pos Satpam" />
        <Text style={styles.legendCount}>{filteredReports.length} titik</Text>
      </View>
    </View>
  );
}

const LegendItem = ({ color, label }) => (
  <View style={styles.legendItem}>
    <View style={[styles.legendDot, { backgroundColor: color }]} />
    <Text style={styles.legendLabel}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { paddingHorizontal: SPACING.base, paddingTop: 55, paddingBottom: SPACING.md, backgroundColor: COLORS.background },
  title: { fontFamily: TYPOGRAPHY.fontFamily.bold, fontSize: TYPOGRAPHY.sizes.xl, color: COLORS.textPrimary },
  subtitle: { fontFamily: TYPOGRAPHY.fontFamily.regular, fontSize: TYPOGRAPHY.sizes.sm, color: COLORS.textSecondary, marginTop: 2 },
  filterRow: { flexDirection: 'row', paddingHorizontal: SPACING.base, gap: SPACING.sm, marginBottom: SPACING.sm },
  filterBtn: { paddingHorizontal: SPACING.md, paddingVertical: 8, borderRadius: RADIUS.full, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
  filterText: { fontFamily: TYPOGRAPHY.fontFamily.medium, fontSize: TYPOGRAPHY.sizes.sm, color: COLORS.textSecondary },
  map: { flex: 1, backgroundColor: '#0d1117' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: SPACING.md },
  loadingText: { fontFamily: TYPOGRAPHY.fontFamily.regular, fontSize: TYPOGRAPHY.sizes.base, color: COLORS.textSecondary },
  legend: { flexDirection: 'row', alignItems: 'center', padding: SPACING.md, paddingBottom: 30, backgroundColor: COLORS.surface, borderTopWidth: 1, borderTopColor: COLORS.border, gap: SPACING.base },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendLabel: { fontFamily: TYPOGRAPHY.fontFamily.regular, fontSize: TYPOGRAPHY.sizes.sm, color: COLORS.textSecondary },
  legendCount: { marginLeft: 'auto', fontFamily: TYPOGRAPHY.fontFamily.semiBold, fontSize: TYPOGRAPHY.sizes.sm, color: COLORS.primary },
});
