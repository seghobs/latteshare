'use client';

import React, { useState, useTransition, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { MoreHorizontal, Edit3, Trash2, Download, Link as LinkIcon, X, Loader2 } from 'lucide-react';
import { deleteImageAction, updateImageAction } from '@/lib/actions';
import styles from './PostActionsMenu.module.css';

interface PostActionsMenuProps {
  imageId: string;
  imageUrl: string;
  imageTitle: string;
  imageDescription: string;
  imageStatus: 'approved' | 'pending';
  canDelete: boolean;
  canEdit: boolean;
  isAdmin: boolean;
}

export default function PostActionsMenu({
  imageId,
  imageUrl,
  imageTitle,
  imageDescription,
  imageStatus,
  canDelete,
  canEdit,
  isAdmin,
}: PostActionsMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  
  // Edit form states
  const [title, setTitle] = useState(imageTitle);
  const [description, setDescription] = useState(imageDescription);
  const [status, setStatus] = useState<'approved' | 'pending'>(imageStatus);
  const [editError, setEditError] = useState<string | null>(null);
  
  const [copied, setCopied] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleToggle = () => {
    setIsOpen(!isOpen);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Link kopyalanamadı:', err);
    }
    setIsOpen(false);
  };

  const handleDelete = async () => {
    if (!window.confirm('Bu görseli silmek istediğinizden emin misiniz?')) {
      return;
    }
    
    setIsOpen(false);
    startTransition(async () => {
      const res = await deleteImageAction(imageId);
      if (res.success) {
        router.push('/');
        router.refresh();
      } else {
        alert(res.error || 'Resim silinirken bir hata oluştu.');
      }
    });
  };

  const handleEditOpen = () => {
    setTitle(imageTitle);
    setDescription(imageDescription);
    setStatus(imageStatus);
    setEditError(null);
    setIsEditOpen(true);
    setIsOpen(false);
  };

  const handleEditClose = () => {
    if (isPending) return;
    setIsEditOpen(false);
  };

  const handleEditSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setEditError(null);

    const activeTitle = title.trim() || description.trim().substring(0, 40) || 'Gönderi';

    const formData = new FormData();
    formData.append('title', activeTitle);
    formData.append('description', description.trim());
    formData.append('status', status);

    startTransition(async () => {
      const res = await updateImageAction(imageId, null, formData);
      if (res.success) {
        setIsEditOpen(false);
        router.refresh();
      } else {
        setEditError(res.error || 'Güncelleme yapılamadı.');
      }
    });
  };

  return (
    <div className={styles.container} ref={dropdownRef}>
      <button
        type="button"
        onClick={handleToggle}
        className={styles.menuBtn}
        aria-label="İşlemler Menüsü"
      >
        <MoreHorizontal size={20} />
      </button>

      {isOpen && (
        <>
          <div className={styles.backdrop} onClick={() => setIsOpen(false)} />
          <div className={styles.dropdown}>
            {canEdit && (
              <button
                type="button"
                className={styles.menuItem}
                onClick={handleEditOpen}
              >
                <Edit3 size={16} />
                <span>Düzenle</span>
              </button>
            )}

            <button
              type="button"
              className={styles.menuItem}
              onClick={handleCopyLink}
            >
              <LinkIcon size={16} />
              <span>{copied ? 'Kopyalandı!' : 'Paylaş (Linki Kopyala)'}</span>
            </button>

            <a
              href={imageUrl}
              download={`${imageTitle.toLowerCase().replace(/\s+/g, '-')}.jpg`}
              className={styles.menuItemLink}
              onClick={() => setIsOpen(false)}
            >
              <Download size={16} />
              <span>Görseli İndir</span>
            </a>

            {canDelete && (
              <button
                type="button"
                className={`${styles.menuItem} ${styles.deleteItem}`}
                onClick={handleDelete}
                disabled={isPending}
              >
                {isPending ? (
                  <Loader2 className="animate-spin" size={16} />
                ) : (
                  <Trash2 size={16} />
                )}
                <span>Sil</span>
              </button>
            )}
          </div>
        </>
      )}

      {isEditOpen && (
        <div className={styles.modalOverlay} onClick={handleEditClose}>
          <div
            className={styles.modalContent}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Görsel Detaylarını Düzenle</h3>
              <button
                type="button"
                onClick={handleEditClose}
                className={styles.closeBtn}
                disabled={isPending}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className={styles.form}>
              {editError && (
                <div className={styles.errorBox}>
                  <span>{editError}</span>
                </div>
              )}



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
                  onClick={handleEditClose}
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
                  style={{
                    padding: '10px 18px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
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
    </div>
  );
}
