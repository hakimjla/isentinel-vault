import React, { useEffect, useState, useRef } from 'react';
import api from '../services/api';
import { toast } from 'react-toastify';
import { UploadCloud, Trash2, Download, Share2, File, Eye, FileText, Image, Film, Archive, RefreshCw, Lock } from 'lucide-react';
import './Shared.css';
import './FileManager.css';
import FilePreview from '../components/FilePreview';

const iconForType = mime => {
  if (!mime) return <File size={20} />;
  if (mime.startsWith('image/')) return <Image size={20} color="#0ea5e9" />;
  if (mime.startsWith('video/')) return <Film size={20} color="#8b5cf6" />;
  if (mime.includes('pdf') || mime.includes('text')) return <FileText size={20} color="#f59e0b" />;
  if (mime.includes('zip') || mime.includes('rar')) return <Archive size={20} color="#6b7280" />;
  return <File size={20} color="#64748b" />;
};
const fmtSize = b => { if (!b) return '0 B'; if (b < 1024) return b + ' B'; if (b < 1048576) return (b/1024).toFixed(1)+' KB'; return (b/1048576).toFixed(1)+' MB'; };

export default function FileManager() {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [shareModal, setShareModal] = useState(null);
  const [shareForm, setShareForm] = useState({ password: '', expires_hours: 24, max_downloads: '' });
  const [shareResult, setShareResult] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);
  const fileInput = useRef();

  const load = () => { setLoading(true); api.get('/files/').then(r => setFiles(r.data.files)).finally(() => setLoading(false)); };
  useEffect(() => { load(); }, []);

  const uploadFiles = async fileList => {
    setUploading(true); let success = 0;
    for (const f of fileList) {
      const fd = new FormData(); fd.append('file', f);
      try { await api.post('/files/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } }); success++; }
      catch { toast.error(`Failed to upload ${f.name}`); }
    }
    if (success) { toast.success(`${success} file(s) uploaded`); load(); }
    setUploading(false);
  };

  const handleDrop = e => { e.preventDefault(); setDragOver(false); uploadFiles(Array.from(e.dataTransfer.files)); };
  const handleDelete = async id => {
    if (!window.confirm('Delete this file?')) return;
    try { await api.delete(`/files/${id}`); toast.success('File deleted'); load(); } catch { toast.error('Delete failed'); }
  };
  const handleDownload = async (id, name) => {
    try {
      const res = await api.get(`/files/${id}/download`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
    } catch { toast.error('Download failed'); }
  };
  const openShare = file => { setShareModal(file); setShareResult(null); };
  const createShare = async () => {
    try {
      const payload = { file_id: shareModal.id, expires_hours: parseInt(shareForm.expires_hours)||24, password: shareForm.password||undefined, max_downloads: shareForm.max_downloads ? parseInt(shareForm.max_downloads) : undefined };
      const res = await api.post('/sharing/create', payload);
      setShareResult({ ...res.data, full_url: `${window.location.origin}${res.data.share_url}` });
      toast.success('Share link created!');
    } catch { toast.error('Failed to create share link'); }
  };

  return (
    <div className="file-manager">
      <div className="page-header">
        <div><h2>File Manager</h2><p>Upload and manage your encrypted files</p></div>
        <div className="header-actions">
          <button className="btn-outline" onClick={load}><RefreshCw size={16} /> Refresh</button>
          <button className="btn-primary-sm" onClick={() => fileInput.current.click()}><UploadCloud size={16} /> Upload Files</button>
          <input ref={fileInput} type="file" multiple hidden onChange={e => uploadFiles(Array.from(e.target.files))} />
        </div>
      </div>
      <div className={`drop-zone ${dragOver ? 'drag-active' : ''} ${uploading ? 'uploading' : ''}`}
        onDragOver={e => { e.preventDefault(); setDragOver(true); }} onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop} onClick={() => fileInput.current.click()}>
        <UploadCloud size={36} color={dragOver ? '#0ea5e9' : '#94a3b8'} />
        <p>{uploading ? 'Uploading...' : 'Drop files here or click to upload'}</p>
        <span>All files are AES-256 encrypted automatically</span>
        <div className="enc-badge"><Lock size={12} /> End-to-End Encrypted</div>
      </div>
      <div className="card">
        <div className="card-header"><File size={18} /><h3>Your Files ({files.length})</h3></div>
        {loading ? <div className="page-loading">Loading files...</div> : files.length === 0 ? (
          <div className="empty-state"><UploadCloud size={40} color="#94a3b8" /><p>No files yet. Upload your first file above.</p></div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>File</th><th>Size</th><th>Type</th><th>Downloads</th><th>Encrypted</th><th>Uploaded</th><th>Actions</th></tr></thead>
              <tbody>
                {files.map(f => (
                  <tr key={f.id}>
                    <td><div className="file-name-cell">{iconForType(f.mime_type)}<span>{f.filename}</span></div></td>
                    <td>{fmtSize(f.file_size)}</td>
                    <td><span className="mime-badge">{f.mime_type || 'unknown'}</span></td>
                    <td>{f.download_count}</td>
                    <td>{f.is_encrypted ? <span className="enc-chip"><Lock size={11} /> AES-256</span> : <span className="plain-chip">Plain</span>}</td>
                    <td className="time-cell">{new Date(f.created_at).toLocaleDateString()}</td>
                    <td>
                      <div className="action-btns">
                        <button className="icon-action preview" title="Preview" onClick={() => { console.log("Preview clicked:", f); setPreviewFile(f); }}><Eye size={15} /></button>
                        <button className="icon-action dl" onClick={() => handleDownload(f.id, f.filename)}><Download size={15} /></button>
                        <button className="icon-action share" onClick={() => openShare(f)}><Share2 size={15} /></button>
                        <button className="icon-action del" onClick={() => handleDelete(f.id)}><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {previewFile && (
        <FilePreview
          file={previewFile}
          onClose={() => setPreviewFile(null)}
          onDownload={handleDownload}
        />
      )}

      {shareModal && (
        <div className="modal-overlay" onClick={() => setShareModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>Share File</h3>
            <p className="modal-file-name"><FileText size={14} /> {shareModal.filename}</p>
            {!shareResult ? (
              <>
                <div className="form-group"><label>Password (optional)</label><input type="password" value={shareForm.password} onChange={e => setShareForm({...shareForm, password: e.target.value})} placeholder="Leave blank for no password" /></div>
                <div className="form-row">
                  <div className="form-group"><label>Expires in (hours)</label><input type="number" value={shareForm.expires_hours} onChange={e => setShareForm({...shareForm, expires_hours: e.target.value})} min={1} /></div>
                  <div className="form-group"><label>Max Downloads</label><input type="number" value={shareForm.max_downloads} onChange={e => setShareForm({...shareForm, max_downloads: e.target.value})} placeholder="Unlimited" min={1} /></div>
                </div>
                <div className="modal-actions">
                  <button className="btn-outline" onClick={() => setShareModal(null)}>Cancel</button>
                  <button className="btn-primary-sm" onClick={createShare}>Create Link</button>
                </div>
              </>
            ) : (
              <div className="share-result">
                <p className="share-url-label">Share Link:</p>
                <div className="share-url-box">
                  <span>{shareResult.full_url}</span>
                  <button onClick={() => { navigator.clipboard.writeText(shareResult.full_url); toast.success('Copied!'); }}>Copy</button>
                </div>
                <p className="share-expiry">Expires: {new Date(shareResult.expires_at).toLocaleString()}</p>
                <button className="btn-outline" onClick={() => setShareModal(null)}>Close</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
