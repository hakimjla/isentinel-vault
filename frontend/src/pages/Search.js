import React, { useState } from 'react';
import api from '../services/api';
import { toast } from 'react-toastify';
import { Search, Download, Trash2, File, Image, FileText, Film, Archive, X, Lock, Filter, SortAsc, SortDesc } from 'lucide-react';
import './Shared.css';
import './Search.css';

const iconForType = mime => {
  if (!mime) return <File size={18} />;
  if (mime.startsWith('image/')) return <Image size={18} color="#0ea5e9" />;
  if (mime.startsWith('video/')) return <Film size={18} color="#8b5cf6" />;
  if (mime.includes('pdf') || mime.includes('text')) return <FileText size={18} color="#f59e0b" />;
  if (mime.includes('zip')) return <Archive size={18} color="#6b7280" />;
  return <File size={18} color="#64748b" />;
};

const fmtSize = b => {
  if (!b) return '0 B';
  if (b < 1024) return b + ' B';
  if (b < 1048576) return (b/1024).toFixed(1) + ' KB';
  return (b/1048576).toFixed(1) + ' MB';
};

const MIME_TYPES = [
  { label: 'All Types', value: '' },
  { label: 'Images', value: 'image/' },
  { label: 'PDFs', value: 'application/pdf' },
  { label: 'Videos', value: 'video/' },
  { label: 'Text Files', value: 'text/' },
  { label: 'Archives', value: 'zip' },
];

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    mime: '', date_from: '', date_to: '',
    min_size: '', max_size: '', sort: 'created_at', order: 'desc'
  });

  const handleSearch = async (e) => {
    e && e.preventDefault();
    setLoading(true);
    setSearched(true);
    try {
      const params = new URLSearchParams({ q: query });
      Object.entries(filters).forEach(([k, v]) => { if (v) params.append(k, v); });
      const res = await api.get('/files/search?' + params.toString());
      setResults(res.data.files || []);
    } catch {
      toast.error('Search failed');
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (id, name) => {
    try {
      const res = await api.get('/files/' + id + '/download', { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url; a.download = name; a.click();
      URL.revokeObjectURL(url);
    } catch { toast.error('Download failed'); }
  };

  const handleDelete = async id => {
    if (!window.confirm('Delete this file?')) return;
    try {
      await api.delete('/files/' + id);
      setResults(prev => prev.filter(f => f.id !== id));
      toast.success('File deleted');
    } catch { toast.error('Delete failed'); }
  };

  const clearSearch = () => {
    setQuery('');
    setResults([]);
    setSearched(false);
    setFilters({ mime: '', date_from: '', date_to: '', min_size: '', max_size: '', sort: 'created_at', order: 'desc' });
  };

  const resultLabel = () => {
    if (loading) return 'Searching...';
    if (results.length === 0) return 'No results found';
    return results.length + ' file(s) found';
  };

  return (
    <div className="search-page">
      <div className="page-header">
        <div><h2>File Search</h2><p>Search and filter all your encrypted files</p></div>
      </div>

      <div className="search-hero">
        <form onSubmit={handleSearch} className="search-form">
          <div className="search-input-wrap">
            <Search size={20} className="search-icon" />
            <input
              type="text" value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search files by name or type..."
              className="search-main-input"
            />
            {query && (
              <button type="button" className="search-clear-btn" onClick={clearSearch}>
                <X size={16} />
              </button>
            )}
          </div>
          <button type="submit" className="btn-primary-sm" disabled={loading}>
            {loading ? 'Searching...' : 'Search'}
          </button>
          <button
            type="button"
            className={showFilters ? 'btn-outline active' : 'btn-outline'}
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter size={16} /> Filters
          </button>
        </form>

        {showFilters && (
          <div className="filters-panel">
            <div className="filters-grid">
              <div className="form-group">
                <label>File Type</label>
                <select value={filters.mime} onChange={e => setFilters(f => ({ ...f, mime: e.target.value }))}>
                  {MIME_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Date From</label>
                <input type="date" value={filters.date_from}
                  onChange={e => setFilters(f => ({ ...f, date_from: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Date To</label>
                <input type="date" value={filters.date_to}
                  onChange={e => setFilters(f => ({ ...f, date_to: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Sort By</label>
                <div className="sort-wrap">
                  <select value={filters.sort}
                    onChange={e => setFilters(f => ({ ...f, sort: e.target.value }))}>
                    <option value="created_at">Date Uploaded</option>
                    <option value="original_filename">File Name</option>
                    <option value="file_size">File Size</option>
                  </select>
                  <button type="button" className="sort-order-btn"
                    onClick={() => setFilters(f => ({ ...f, order: f.order === 'desc' ? 'asc' : 'desc' }))}>
                    {filters.order === 'desc' ? <SortDesc size={16} /> : <SortAsc size={16} />}
                  </button>
                </div>
              </div>
            </div>
            <div className="filters-actions">
              <button className="btn-outline" onClick={clearSearch}>Clear</button>
              <button className="btn-primary-sm" onClick={handleSearch}>Apply and Search</button>
            </div>
          </div>
        )}
      </div>

      {!searched && (
        <div className="search-empty-state">
          <Search size={64} color="#cbd5e1" />
          <h3>Search your files</h3>
          <p>Type a filename or use filters to find files</p>
          <div className="search-tips">
            <div className="tip">Search by filename</div>
            <div className="tip">Filter by date range</div>
            <div className="tip">Filter by file size</div>
            <div className="tip">Filter by file type</div>
          </div>
        </div>
      )}

      {searched && (
        <div className="card">
          <div className="card-header">
            <Search size={18} />
            <h3>{resultLabel()}</h3>
          </div>
          {!loading && results.length === 0 ? (
            <div className="empty-state">
              <Search size={40} color="#94a3b8" />
              <p>No files match your search</p>
              <button className="btn-outline" onClick={clearSearch}>Clear Search</button>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>File</th><th>Size</th><th>Type</th>
                    <th>Downloads</th><th>Encrypted</th><th>Date</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map(f => (
                    <tr key={f.id}>
                      <td>
                        <div className="file-name-cell">
                          {iconForType(f.mime_type)}
                          <span>{f.filename}</span>
                        </div>
                      </td>
                      <td>{fmtSize(f.file_size)}</td>
                      <td><span className="mime-badge">{f.mime_type || 'unknown'}</span></td>
                      <td>{f.download_count}</td>
                      <td>
                        {f.is_encrypted
                          ? <span className="enc-chip"><Lock size={11} /> AES-256</span>
                          : <span className="plain-chip">Plain</span>}
                      </td>
                      <td className="time-cell">{new Date(f.created_at).toLocaleDateString()}</td>
                      <td>
                        <div className="action-btns">
                          <button className="icon-action dl"
                            onClick={() => handleDownload(f.id, f.filename)}>
                            <Download size={15} />
                          </button>
                          <button className="icon-action del"
                            onClick={() => handleDelete(f.id)}>
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
