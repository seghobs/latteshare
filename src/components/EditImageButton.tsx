'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Edit3, X, Loader2 } from 'lucide-react';
import { updateImageAction } from '@/lib/actions';
import styles from './EditImageButton.module.css';

interface EditImageButtonProps {
  imageId: string;
  initialTitle: string;
  initialDescription: string;
  isAdmin: boolean;
  imageStatus: 'approved' | 'pending';
}

export default function EditImageButton({
  imageId,
  initialTitle,
  initialDescription,
  isAdmin,
  imageStatus,
}: EditImageButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);
  const [status, setStatus] = useState<'approved' | 'pending'>(imageStatus);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleOpen = () => {
    setTitle(initialTitle);
    setDescription(initialDescription);
    setStatus(imageStatus);
    setError(null);
    setIsOpen(true);
  };

  const handleClose = () => {
    if (isPending) return;
    setIsOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Başlık alanı boş bırakılamaz.');
      return;
    }

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('description', description.trim());
    formData.append('status', status);

    startTransition(async () => {
      const res = await updateImageAction(imageId, null, formData);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.error || 'Güncelleme yapılamadı.');
      }
    });
  };

  return (
    <>
      <button 
        type="button" 
        onClick={handleOpen} 
        className={styles.editBtn}
      >
        <Edit3 size={18} />
        <span>Detayları Düzenle</span>
      </button>

      {isOpen && (
        <div className={styles.modalOverlay} onClick={handleClose}>
          <div 
            className={styles.modalContent} 
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Görsel Detaylarını Düzenle</h3>
              <button 
                type="button" 
                onClick={handleClose} 
                className={styles.closeBtn}
                disabled={isPending}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className={styles.form}>
              {error && (
                <div className={styles.errorBox}>
                  <span>{error}</span>
                </div>
              )}

              <div className={styles.formGroup}>
                <label htmlFor="edit-title" className={styles.label}>
                  Başlık
                </label>
                <input
                  id="edit-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={styles.input}
                  placeholder="Görsel başlığı girin"
                  maxLength={60}
                  disabled={isPending}
                  required
                />
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="edit-desc" className={styles.label}>
                  Açıklama
                </label>
                <textarea
                  id="edit-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className={styles.textarea}
                  placeholder="Görsel açıklaması girin"
                  rows={4}
                  maxLength={300}
                  disabled={isPending}
                />
              </div>

              {isAdmin && (
                <div className={styles.formGroup}>
                  <label htmlFor="edit-status" className={styles.label}>
                    Yayın Durumu (Yönetici)
                  </label>
                  <select
                    id="edit-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'approved' | 'pending')}
                    className={styles.select}
                    disabled={isPending}
                  >
                    <option value="approved">Yayında (Approved)</option>
                    <option value="pending">Beklemede (Pending)</option>
                  </select>
                </div>
              )}

              <div className={styles.formActions}>
                <button
                  type="button"
                  onClick={handleClose}
                  className="btn btn-secondary"
                  disabled={isPending}
                  style={{ padding: '10px 18px' }}
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isPending}
                  style={{ padding: '10px 18px', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                  {isPending ? (
                    <>
                      <Loader2 className="animate-spin" size={16} />
                      <span>Kaydediliyor...</span>
                    </>
                  ) : (
                    <span>Değişiklikleri Kaydet</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
