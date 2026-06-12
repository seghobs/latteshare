'use client';

import React, { useActionState, useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { UploadCloud, X, AlertCircle, Loader2 } from 'lucide-react';
import { uploadImageAction } from '@/lib/actions';
import styles from './UploadForm.module.css';

export default function UploadForm() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [isDragActive, setIsDragActive] = useState(false);
  const [state, formAction, isPending] = useActionState(uploadImageAction, null);

  useEffect(() => {
    if (state?.success && state?.image) {
      if (state.image.postType === 'reel') {
        router.push(`/reels?reelId=${state.image.id}`);
      } else {
        router.push(`/image/${state.image.id}`);
      }
      router.refresh();
    }
  }, [state, router]);

  // File input değerini senkronize et
  const syncFileInput = (filesList: File[]) => {
    if (fileInputRef.current) {
      const dataTransfer = new DataTransfer();
      filesList.forEach(f => dataTransfer.items.add(f));
      fileInputRef.current.files = dataTransfer.files;
    }
  };

  const handleFiles = (incomingFiles: FileList) => {
    const filesArray = Array.from(incomingFiles);
    const firstVideo = filesArray.find(f => f.type.startsWith('video/'));
    
    let newFiles: File[] = [];
    
    if (firstVideo) {
      newFiles = [firstVideo];
      alert('Video seçildiğinde sadece tek bir video Reels olarak paylaşılabilir.');
    } else {
      const imageFiles = filesArray.filter(f => f.type.startsWith('image/'));
      if (imageFiles.length === 0) return;
      
      const currentImages = selectedFiles.filter(f => f.type.startsWith('image/'));
      newFiles = [...currentImages, ...imageFiles];
    }

    setSelectedFiles(newFiles);
    setPreviewUrls(newFiles.map(f => URL.createObjectURL(f)));
    syncFileInput(newFiles);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(e.target.files);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(false);
    if (e.dataTransfer.files) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleRemoveFile = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const newFiles = selectedFiles.filter((_, idx) => idx !== index);
    setSelectedFiles(newFiles);
    setPreviewUrls(newFiles.map(f => URL.createObjectURL(f)));
    syncFileInput(newFiles);
  };

  const triggerSelect = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className={`${styles.formCard} glass-panel`}>
      <div>
        <h2 className={styles.title}>Yeni Paylaşım Yayınla</h2>
        <p className={styles.subtitle}>Görsel, kaydırmalı albüm postu veya video Reels paylaşın</p>
      </div>

      <form action={formAction} className={styles.form}>
        {state?.error && (
          <div className={styles.errorBox}>
            <AlertCircle size={16} />
            <span>{state.error}</span>
          </div>
        )}

        {/* Dosya Seçim Alanı */}
        <div className={styles.formGroup}>
          <label className={styles.label}>Dosya Seçin (Resim veya Video)</label>
          
          <input
            type="file"
            id="images"
            name="images"
            accept="image/*,video/*"
            multiple
            required={selectedFiles.length === 0}
            ref={fileInputRef}
            onChange={handleFileChange}
            style={{ display: 'none' }}
            disabled={isPending}
          />

          {previewUrls.length === 0 ? (
            <div 
              className={`${styles.dropZone} ${isDragActive ? styles.dropZoneActive : ''}`}
              onClick={triggerSelect}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <UploadCloud size={48} style={{ color: 'var(--color-latte)' }} />
              <p className={styles.dropZoneText}>
                Dosyaları buraya sürükleyip bırakın veya{' '}
                <span className={styles.dropZoneLink}>tıklayarak seçin</span>
              </p>
              <p style={{ fontSize: '0.75rem', color: 'var(--color-muted)' }}>
                Resim dosyaları seçebilir veya Reels olarak paylaşmak için video yükleyebilirsiniz.
              </p>
            </div>
          ) : (
            <div className={styles.previewsContainer}>
              {previewUrls.map((url, idx) => (
                <div key={idx} className={styles.previewThumbWrapper}>
                  {selectedFiles[idx]?.type.startsWith('video/') ? (
                    <video 
                      src={url} 
                      className={styles.previewThumb} 
                      muted 
                      playsInline 
                    />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img 
                      src={url} 
                      alt={`Önizleme ${idx + 1}`} 
                      className={styles.previewThumb}
                    />
                  )}
                  <button 
                    type="button" 
                    className={styles.thumbRemoveBtn}
                    onClick={(e) => handleRemoveFile(idx, e)}
                    title="Dosyayı Kaldır"
                    disabled={isPending}
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
              
              {!selectedFiles[0]?.type.startsWith('video/') && (
                <div 
                  className={`${styles.previewThumbWrapper} ${styles.addMoreBtn}`} 
                  onClick={triggerSelect}
                  title="Daha Fazla Görsel Ekle"
                >
                  <UploadCloud size={20} style={{ color: 'var(--color-latte)' }} />
                  <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--color-muted)', marginTop: '4px' }}>Ekle</span>
                </div>
              )}
            </div>
          )}
        </div>



        {selectedFiles[0]?.type.startsWith('video/') && (
          <div className={styles.infoBadge} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', borderRadius: '8px', backgroundColor: 'rgba(200, 157, 124, 0.12)', border: '1px solid var(--border-color)', marginBottom: '14px', color: 'var(--color-dark-roast)', fontSize: '0.85rem' }}>
            <AlertCircle size={16} style={{ color: 'var(--color-latte)' }} />
            <span>Seçilen video Reels akışında dikey video olarak paylaşılacaktır.</span>
            <input type="hidden" name="postType" value="reel" />
          </div>
        )}

        {/* Açıklama Girişi */}
        <div className={styles.formGroup}>
          <label htmlFor="description" className={styles.label}>Açıklama</label>
          <textarea
            id="description"
            name="description"
            required
            className={styles.textarea}
            placeholder="Paylaşım hakkında bir şeyler yazın..."
            maxLength={300}
            disabled={isPending}
          />
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          style={{ width: '100%', marginTop: '12px' }}
          disabled={isPending}
        >
          {isPending ? (
            <>
              <Loader2 className="animate-spin" size={18} />
              <span>Görseller Kaydediliyor...</span>
            </>
          ) : (
            'Paylaşımı Yayınla'
          )}
        </button>
      </form>
    </div>
  );
}
