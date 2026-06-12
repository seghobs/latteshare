'use client';

import React, { useState, useTransition, useEffect } from 'react';
import { Send, Check, X, Check as CheckIcon, Loader2 } from 'lucide-react';
import { incrementShareAction, getRecentChatPartnersAction, sharePostToUsersAction } from '@/lib/actions';
import styles from './ShareButton.module.css';

interface ShareButtonProps {
  imageId: string;
  initialSharesCount: number;
  session: {
    id: string;
    username: string;
    role: string;
  } | null;
}

export default function ShareButton({ imageId, initialSharesCount, session }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);
  const [sharesCount, setSharesCount] = useState(initialSharesCount);
  const [isPending, startTransition] = useTransition();

  // Modal Durumları
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [contacts, setContacts] = useState<any[]>([]);
  const [selectedUsernames, setSelectedUsernames] = useState<string[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [sendingShare, setSendingShare] = useState(false);

  // Modal açıldığında sohbet geçmişi ve takipçileri yükle
  useEffect(() => {
    if (isModalOpen && session) {
      setLoadingContacts(true);
      getRecentChatPartnersAction().then(res => {
        if (res.success && res.users) {
          setContacts(res.users);
        }
        setLoadingContacts(false);
      });
    }
  }, [isModalOpen, session]);

  const handleShareClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    // Giriş yapılmışsa paylaşım modalını aç
    if (session) {
      setIsModalOpen(true);
      setSelectedUsernames([]);
      return;
    }

    // Giriş yapılmamışsa linki kopyalama davranışına düş
    handleCopyLink();
  };

  const handleCopyLink = async () => {
    try {
      const shareUrl = `${window.location.origin}/image/${imageId}`;
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      
      // Paylaşım sayısını artır
      setSharesCount(prev => prev + 1);
      startTransition(async () => {
        await incrementShareAction(imageId);
      });
      setIsModalOpen(false);
    } catch (err) {
      console.error('Paylaşım linki kopyalanamadı:', err);
    }
  };

  const toggleSelectUser = (username: string) => {
    setSelectedUsernames(prev => 
      prev.includes(username) 
        ? prev.filter(u => u !== username) 
        : [...prev, username]
    );
  };

  const handleSendShare = async () => {
    if (selectedUsernames.length === 0 || sendingShare) return;

    setSendingShare(true);
    const res = await sharePostToUsersAction(imageId, selectedUsernames);
    if (res.success) {
      setSharesCount(res.shares || sharesCount + 1);
      setIsModalOpen(false);
      alert('Gönderi seçilen kişilere başarıyla gönderildi!');
    } else {
      alert(res.error || 'Gönderi paylaşılırken bir hata oluştu.');
    }
    setSendingShare(false);
  };

  const getInitials = (name: string) => name.substring(0, 2).toUpperCase();

  const getAvatarColor = (name: string) => {
    const colors = [
      '#5c3d2e', // Espresso Dark
      '#865439', // Mocha Medium
      '#c68b59', // Caramel Warm
      '#b85c38', // Coffee Roast
      '#a64b2a', // Amber Roast
      '#6b4f4f'  // Milk Foam Brown
    ];
    let sum = 0;
    for (let i = 0; i < name.length; i++) {
      sum += name.charCodeAt(i);
    }
    return colors[sum % colors.length];
  };

  return (
    <>
      <button 
        onClick={handleShareClick}
        disabled={isPending}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          background: 'none',
          border: 'none',
          color: copied ? 'var(--color-primary)' : 'var(--color-muted)',
          cursor: 'pointer',
          fontSize: '0.85rem',
          fontWeight: 600,
          padding: '6px 12px',
          borderRadius: '20px',
          backgroundColor: copied ? 'rgba(78, 54, 41, 0.08)' : 'rgba(78, 54, 41, 0.04)',
          transition: 'all 0.2s ease',
          outline: 'none'
        }}
        title={session ? "Gönderiyi Paylaş" : "Linki Kopyala ve Paylaş"}
        type="button"
      >
        {copied ? (
          <>
            <Check size={16} style={{ color: 'var(--color-primary)' }} />
            <span>{sharesCount}</span>
          </>
        ) : (
          <>
            <Send size={16} style={{ transform: 'rotate(-25deg) translateY(-1px)' }} />
            <span>{sharesCount}</span>
          </>
        )}
      </button>

      {/* INSTAGRAM TARZI PAYLAŞIM MODALI */}
      {isModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsModalOpen(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Gönderiyi Paylaş</h3>
              <button 
                type="button" 
                onClick={() => setIsModalOpen(false)} 
                className={styles.closeBtn}
              >
                <X size={18} />
              </button>
            </div>

            {loadingContacts ? (
              <div className={styles.emptyState}>
                <Loader2 className="animate-spin" style={{ margin: '0 auto' }} size={24} />
              </div>
            ) : contacts.length === 0 ? (
              <div className={styles.emptyState}>
                Paylaşabileceğiniz aktif bir sohbet veya takipçi bulunamadı.
              </div>
            ) : (
              <div className={styles.contactsList}>
                {contacts.map((contact) => {
                  const isSelected = selectedUsernames.includes(contact.username);
                  return (
                    <button
                      key={contact.username}
                      type="button"
                      className={styles.contactItem}
                      onClick={() => toggleSelectUser(contact.username)}
                    >
                      {contact.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={contact.avatarUrl} alt={contact.username} className={styles.avatar} />
                      ) : (
                        <div 
                          className={styles.avatar} 
                          style={{ backgroundColor: getAvatarColor(contact.username) }}
                        >
                          {getInitials(contact.username)}
                        </div>
                      )}
                      <div className={styles.contactInfo}>
                        <span className={styles.username}>@{contact.username}</span>
                        {contact.fullName && <span className={styles.fullName}>{contact.fullName}</span>}
                      </div>
                      <div className={`${styles.checkbox} ${isSelected ? styles.checkboxActive : ''}`}>
                        <CheckIcon size={12} />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className={styles.modalFooter}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleSendShare}
                disabled={selectedUsernames.length === 0 || sendingShare}
                style={{
                  padding: '10px',
                  borderRadius: '24px',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  width: '100%',
                }}
              >
                {sendingShare ? (
                  <>
                    <Loader2 className="animate-spin" size={16} />
                    <span>Gönderiliyor...</span>
                  </>
                ) : (
                  <>
                    <Send size={16} style={{ transform: 'rotate(-25deg) translateY(-1px)' }} />
                    <span>Gönder ({selectedUsernames.length})</span>
                  </>
                )}
              </button>
              <button 
                type="button" 
                className={styles.copyLinkButton}
                onClick={handleCopyLink}
              >
                Linki Kopyala
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
