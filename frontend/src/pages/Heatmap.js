import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { Calendar, Activity, TrendingUp } from 'lucide-react';
import './Shared.css';
import './Heatmap.css';

export default function Heatmap() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tooltip, setTooltip] = useState(null);
  const year = new Date().getFullYear();

  useEffect(() => {
    api.get('/monitoring/heatmap')
      .then(r => setData(r.data.heatmap || []))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const getColor = count => {
    if (!count) return '#f1f5f9';
    if (count <= 2) return '#bfdbfe';
    if (count <= 5) return '#60a5fa';
    if (count <= 10) return '#2563eb';
    if (count <= 20) return '#1d4ed8';
    return '#1e3a8a';
  };

  const buildGrid = () => {
    const map = {};
    data.forEach(d => { map[d.date] = d.count; });
    const weeks = [];
    const cur = new Date(`${year}-01-01`);
    cur.setDate(cur.getDate() - cur.getDay());
    const end = new Date(`${year}-12-31`);
    while (cur <= end) {
      const week = [];
      for (let d = 0; d < 7; d++) {
        const ds = cur.toISOString().slice(0, 10);
        const inYear = cur.getFullYear() === year;
        week.push({ date: ds, count: inYear ? (map[ds] || 0) : null, inYear });
        cur.setDate(cur.getDate() + 1);
      }
      weeks.push(week);
    }
    return weeks;
  };

  const totalEvents = data.reduce((a, d) => a + d.count, 0);
  const activeDays = data.filter(d => d.count > 0).length;
  const peakDay = data.length > 0 ? data.reduce((a, d) => d.count > (a ? a.count : 0) ? d : a, null) : null;
  const weeks = buildGrid();
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const dayLabels = ['S','M','T','W','T','F','S'];

  if (loading) return <div className="page-loading">Building heatmap...</div>;
  if (error) return <div className="page-loading" style={{color:'red'}}>Error: {error}</div>;

  return (
    <div className="heatmap-page">
      <div className="page-header">
        <div><h2>Activity Heatmap</h2><p>Yearly overview of all access events — {year}</p></div>
      </div>
      <div className="heatmap-stats">
        <div className="hm-stat-card"><Activity size={20} color="#0ea5e9" /><div><span className="hm-stat-val">{totalEvents}</span><span className="hm-stat-label">Total Events</span></div></div>
        <div className="hm-stat-card"><Calendar size={20} color="#22c55e" /><div><span className="hm-stat-val">{activeDays}</span><span className="hm-stat-label">Active Days</span></div></div>
        <div className="hm-stat-card"><TrendingUp size={20} color="#8b5cf6" /><div><span className="hm-stat-val">{activeDays > 0 ? (totalEvents/activeDays).toFixed(1) : 0}</span><span className="hm-stat-label">Avg per Day</span></div></div>
        <div className="hm-stat-card"><TrendingUp size={20} color="#f59e0b" /><div><span className="hm-stat-val">{peakDay ? peakDay.count : 0}</span><span className="hm-stat-label">Peak Day</span></div></div>
      </div>
      <div className="card">
        <div className="card-header"><Calendar size={18} /><h3>Activity Calendar — {year}</h3></div>
        <div style={{overflowX:"auto",paddingBottom:8}}>
          <div style={{position:"relative",paddingTop:24,minWidth:700}}>
            <div style={{display:"flex",gap:3,marginBottom:4,marginLeft:28}}>
              {weeks.map((week, wi) => {
                const first = week.find(d => d.inYear);
                if (!first) return <div key={wi} style={{width:13}} />;
                const month = new Date(first.date).getMonth();
                const prev = weeks[wi-1];
                const prevFirst = prev ? prev.find(d => d.inYear) : null;
                const prevMonth = prevFirst ? new Date(prevFirst.date).getMonth() : -1;
                return <div key={wi} style={{width:13,fontSize:9,color:"#94a3b8",fontWeight:600,whiteSpace:"nowrap",overflow:"visible"}}>{month !== prevMonth ? months[month] : ""}</div>;
              })}
            </div>
            <div style={{display:"flex",gap:4}}>
              <div style={{display:"flex",flexDirection:"column",gap:3,marginRight:4}}>
                {dayLabels.map((d,i) => <div key={i} style={{height:13,fontSize:9,color:"#94a3b8",textAlign:"right",lineHeight:"13px"}}>{i%2===1?d:""}</div>)}
              </div>
              {weeks.map((week, wi) => (
                <div key={wi} style={{display:"flex",flexDirection:"column",gap:3}}>
                  {week.map((day, di) => (
                    <div key={di}
                      style={{width:13,height:13,borderRadius:2,background:getColor(day.count),cursor:day.inYear?"pointer":"default"}}
                      onMouseEnter={e => { if (day.inYear) setTooltip({date:day.date,count:day.count,x:e.clientX,y:e.clientY}); }}
                      onMouseLeave={() => setTooltip(null)}
                    />
                  ))}
                </div>
              ))}
            </div>
            <div style={{display:"flex",alignItems:"center",gap:4,marginTop:12}}>
              <span style={{fontSize:11,color:"#94a3b8"}}>Less</span>
              {["#f1f5f9","#bfdbfe","#60a5fa","#2563eb","#1d4ed8","#1e3a8a"].map((c,i) => <div key={i} style={{width:13,height:13,borderRadius:2,background:c}} />)}
              <span style={{fontSize:11,color:"#94a3b8"}}>More</span>
            </div>
          </div>
        </div>
      </div>
      {peakDay && (
        <div className="card">
          <div className="card-header"><TrendingUp size={18}/><h3>Peak Activity Day</h3></div>
          <div style={{display:"flex",alignItems:"center",gap:20,flexWrap:"wrap"}}>
            <span style={{fontSize:"1rem",fontWeight:700,color:"#1e293b"}}>{peakDay.date}</span>
            <span style={{fontSize:"0.9rem",color:"#0ea5e9",fontWeight:600}}>{peakDay.count} events</span>
            <div style={{flex:1,height:8,background:"#f1f5f9",borderRadius:4,minWidth:100}}>
              <div style={{height:"100%",width:"100%",background:"linear-gradient(90deg,#0ea5e9,#0284c7)",borderRadius:4}} />
            </div>
          </div>
        </div>
      )}
      {tooltip && (
        <div style={{position:"fixed",left:tooltip.x+12,top:tooltip.y-40,background:"#1e293b",color:"white",padding:"6px 12px",borderRadius:8,fontSize:12,pointerEvents:"none",zIndex:9999,display:"flex",flexDirection:"column",gap:2}}>
          <strong>{tooltip.date}</strong>
          <span style={{color:"#94a3b8"}}>{tooltip.count} event{tooltip.count!==1?"s":""}</span>
        </div>
      )}
    </div>
  );
}
