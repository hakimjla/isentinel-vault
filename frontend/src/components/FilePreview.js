import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { X, Download, ZoomIn, ZoomOut, RotateCw, FileText, File } from 'lucide-react';
import './FilePreview.css';

export default function FilePreview({ file, onClose, onDownload }) {
  const [blobUrl, setBlobUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setZoom(1);
    setRotation(0);

    if (isPreviewable(file.mime_type)) {
      api.get(`/files/${file.id}/download`, { responseType: 'blob' })
        .then(res => {
          const url = URL.createObjectURL(new Blob([res.data], { type: file.mime_type }));
          setBlobUrl(url);
        })
        .catch(() => setError('Failed to load preview'))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }

    return () => { if (blobUrl) URL.revokeObjectURL(blobUrl); };
  }, [file]);

  const isPreviewable = mime => {
    if (!mime) return false;
    return mime.startsWith('image/') ||
      mime === 'application/pdf' ||
      mime.startsWith('text/') ||
      mime === 'application/json';
  };

  const isImage = mime => mime && mime.startsWith('image/');
  const isPdf = mime => mime === 'application/pdf';
  const isText = mime => mime && (mime.startsWith('text/') || mime === 'application/json');

  const handleKeyDown = e => { if (e.key === 'Escape') onClose(); };
  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (!file) return null;

  return (
    <div className="preview-overlay" onClick={onClose}>
      <div className="preview-modal" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="preview-header">
          <div className="preview-file-info">
            <FileText size={18} color="#0ea5e9" />
            <span className="preview-filename">{file.filename}</span>
            <span className="preview-mime">{file.mime_type}</span>
          </div>
          <div className="preview-actions">
            {isImage(file.mime_type) && (
              <>
                <button className="preview-btn" onClick={() => setZoom(z => Math.min(z + 0.25, 3))} title="Zoom In">
                  <ZoomIn size={18} />
                </button>
                <button className="preview-btn" onClick={() => setZoom(z => Math.max(z - 0.25, 0.25))} title="Zoom Out">
                  <ZoomOut size={18} />
                </button>
                <button className="preview-btn" onClick={() => setRotation(r => (r + 90) % 360)} title="Rotate">
                  <RotateCw size={18} />
                </button>
                <span className="zoom-label">{Math.round(zoom * 100)}%</span>
              </>
            )}
            <button className="preview-btn download-btn" onClick={() => onDownload(file.id, file.filename)} title="Download">
              <Download size={18} />
            </button>
            <button className="preview-btn close-btn" onClick={onClose} title="Close (Esc)">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="preview-body">
          {loading && (
            <div className="preview-loading">
              <div className="preview-spinner" />
              <p>Loading preview...</p>
            </div>
          )}

          {error && (
            <div className="preview-error">
              <File size={48} color="#94a3b8" />
              <p>{error}</p>
              <button className="btn-primary-sm" onClick={() => onDownload(file.id, file.filename)}>
                <Download size={16} /> Download Instead
              </button>
            </div>
          )}

          {!loading && !error && blobUrl && isImage(file.mime_type) && (
            <div className="preview-image-wrap">
              <img
                src={blobUrl}
                alt={file.filename}
                style={{
                  transform: `scale(${zoom}) rotate(${rotation}deg)`,
                  transition: 'transform 0.2s ease'
                }}
                className="preview-image"
              />
            </div>
          )}

          {!loading && !error && blobUrl && isPdf(file.mime_type) && (
            <iframe
              src={blobUrl}
              className="preview-pdf"
              title={file.filename}
            />
          )}

          {!loading && !error && blobUrl && isText(file.mime_type) && (
            <TextPreview url={blobUrl} />
          )}

          {!loading && !error && !isPreviewable(file.mime_type) && (
            <div className="preview-unsupported">
              <File size={64} color="#94a3b8" />
              <h3>Preview not available</h3>
              <p>This file type ({file.mime_type || 'unknown'}) cannot be previewed in the browser.</p>
              <button className="btn-primary-sm" onClick={() => onDownload(file.id, file.filename)}>
                <Download size={16} /> Download File
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TextPreview({ url }) {
  const [text, setText] = useState('');
  useEffect(() => {
    fetch(url).then(r => r.text()).then(setText);
  }, [url]);
  return (
    <div className="preview-text">
      <pre>{text}</pre>
    </div>
  );
}
