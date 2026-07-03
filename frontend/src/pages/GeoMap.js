import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { Globe, MapPin, Wifi } from 'lucide-react';
import './Shared.css';
import './GeoMap.css';

export default function GeoMap() {
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.get('/monitoring/geo-summary')
      .then(r => setLocations(r.data.locations || []))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const internal = locations.filter(l => l.country === 'Internal Network' || l.country === 'Local');
  const external = locations.filter(l => l.country !== 'Internal Network' && l.country !== 'Local');

  if (loading) return <div className="page-loading">Resolving IP locations...</div>;
  if (error) return <div className="page-loading" style={{color:'red'}}>Error: {error}</div>;

  return (
    <div className="geo-map">
      <div className="page-header">
        <div><h2>Geographic Access Map</h2><p>IP locations of access events in the last 7 days</p></div>
      </div>
      <div className="geo-stats">
        <div className="geo-stat-card"><Globe size={22} color="#0ea5e9" /><div><span className="geo-stat-val">{locations.length}</span><span className="geo-stat-label">Unique IPs</span></div></div>
        <div className="geo-stat-card"><MapPin size={22} color="#22c55e" /><div><span className="geo-stat-val">{external.length}</span><span className="geo-stat-label">External IPs</span></div></div>
        <div className="geo-stat-card"><Wifi size={22} color="#8b5cf6" /><div><span className="geo-stat-val">{internal.length}</span><span className="geo-stat-label">Internal IPs</span></div></div>
      </div>
      <div className="card">
        <div className="card-header"><Globe size={18} /><h3>Access Locations</h3></div>
        {locations.length === 0 ? (
          <div className="empty-state"><Globe size={36} color="#94a3b8" /><p>No access data yet</p></div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>IP Address</th><th>Location</th><th>Country</th><th>Region</th><th>ISP</th><th>Risk</th></tr></thead>
              <tbody>
                {locations.map((loc, i) => (
                  <tr key={i}>
                    <td><code style={{background:"#f0f9ff",color:"#0ea5e9",padding:"2px 8px",borderRadius:4,fontSize:"0.82rem"}}>{loc.ip}</code></td>
                    <td><div style={{display:"flex",alignItems:"center",gap:8}}><span style={{fontSize:"1.2rem"}}>{loc.flag}</span><span>{loc.city}{loc.city && loc.country ? ", " : ""}{loc.country}</span></div></td>
                    <td>{loc.country}</td>
                    <td>{loc.region || "—"}</td>
                    <td>{loc.isp || "—"}</td>
                    <td>
                      <span className={`risk-badge ${loc.country === "Unknown" ? "risk-high" : loc.country === "Internal Network" || loc.country === "Local" ? "risk-low" : "risk-med"}`}>
                        {loc.country === "Unknown" ? "High" : loc.country === "Internal Network" || loc.country === "Local" ? "Safe" : "Medium"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
