import React, { useRef, useState } from 'react';
import { uploadToCloudinary, getCloudinaryThumb } from '../lib/cloudinary';
import toast from 'react-hot-toast';

/**
 * Premium image/file upload component with camera capture, compression, and progress
 */
export default function ImageUpload({ onUpload, multiple = false, accept = 'image/*,application/pdf', className = '' }) {
  const fileRef = useRef(null);
  const cameraRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showPicker, setShowPicker] = useState(false);

  async function handleFiles(files) {
    if (!files || files.length === 0) return;
    setShowPicker(false);
    setUploading(true);
    setProgress(0);

    const toUpload = multiple ? Array.from(files) : [files[0]];
    const results = [];

    for (const file of toUpload) {
      if (file.size > 20 * 1024 * 1024) {
        toast.error(`${file.name} is too large (max 20MB)`);
        continue;
      }
      try {
        const result = await uploadToCloudinary(file, {
          onProgress: (pct) => setProgress(pct),
        });
        results.push(result);
      } catch (err) {
        if (err.message.includes('upload_preset')) {
          toast.error('Cloudinary upload preset not configured. Please create "ml_default" unsigned preset.');
        } else {
          toast.error(`Upload failed: ${err.message}`);
        }
      }
    }

    setUploading(false);
    setProgress(0);
    if (results.length > 0) {
      if (multiple) onUpload(results);
      else onUpload(results[0]);
    }
  }

  return (
    <div className={`relative ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setShowPicker(!showPicker)}
        disabled={uploading}
        data-testid="upload-trigger-btn"
        className="flex items-center justify-center w-10 h-10 rounded-xl transition-all hover:scale-105 active:scale-95"
        style={{
          background: 'var(--gradient-primary)',
          boxShadow: '0 4px 12px rgba(109,40,217,0.3)',
          opacity: uploading ? 0.6 : 1,
        }}
      >
        {uploading ? (
          <div className="vp-spinner vp-spinner-sm" style={{ borderTopColor: 'white', borderColor: 'rgba(255,255,255,0.3)' }} />
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
          </svg>
        )}
      </button>

      {/* Upload progress bar */}
      {uploading && (
        <div className="absolute -bottom-1 left-0 right-0 h-0.5 rounded-full overflow-hidden" style={{ background: 'var(--border)' }}>
          <div className="upload-progress-bar" style={{ width: `${progress}%` }} />
        </div>
      )}

      {/* Picker dropdown */}
      {showPicker && !uploading && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setShowPicker(false)} />
          <div
            className="absolute bottom-12 left-0 z-30 rounded-2xl shadow-2xl overflow-hidden w-44 animate-scale-in"
            style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
          >
            <button
              onClick={() => { cameraRef.current.click(); setShowPicker(false); }}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors hover:bg-[var(--surface-2)] text-left"
              style={{ color: 'var(--text)' }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></svg>
              Take Photo
            </button>
            <button
              onClick={() => { fileRef.current.click(); setShowPicker(false); }}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors hover:bg-[var(--surface-2)] text-left"
              style={{ color: 'var(--text)', borderTop: '1px solid var(--border)' }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" /></svg>
              Gallery / File
            </button>
          </div>
        </>
      )}

      {/* Hidden inputs */}
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <input
        ref={fileRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
    </div>
  );
}

/**
 * Inline image attachment preview card
 */
export function AttachmentCard({ url, fileName, isImage, onRemove }) {
  const thumb = isImage ? getCloudinaryThumb(url, { width: 200, height: 140 }) : null;

  return (
    <div
      className="relative inline-flex flex-col rounded-xl overflow-hidden transition-all hover:shadow-md"
      style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', maxWidth: '160px' }}
    >
      {isImage ? (
        <a href={url} target="_blank" rel="noopener noreferrer">
          <img src={thumb || url} alt={fileName} className="w-full h-24 object-cover" />
        </a>
      ) : (
        <a href={url} target="_blank" rel="noopener noreferrer"
          className="flex flex-col items-center justify-center p-4 h-20 gap-1">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
          <span className="text-xs text-center truncate w-full px-1" style={{ color: 'var(--text-2)' }}>{fileName}</span>
        </a>
      )}

      {/* Remove button */}
      {onRemove && (
        <button
          onClick={onRemove}
          className="absolute top-1 right-1 w-5 h-5 rounded-full flex items-center justify-center text-white"
          style={{ background: 'rgba(239,68,68,0.9)' }}
        >
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round">
            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      )}
    </div>
  );
}
