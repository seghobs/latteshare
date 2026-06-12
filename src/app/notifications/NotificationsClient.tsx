'use client';

import React, { useState, useEffect, startTransition } from 'react';
import LinkNext from 'next/link';
import { useRouter } from 'next/navigation';
import { Heart, MessageCircle, UserPlus, MessageSquare, BellOff, Bookmark, AtSign } from 'lucide-react';
import { markNotificationsAsReadAction } from '@/lib/actions';
import styles from './notifications.module.css';

interface NotificationItem {
  id: string;
  userId: string;
  senderId: string;
  senderUsername: string;
  type: 'like' | 'comment' | 'follow' | 'message' | 'favorite' | 'mention';
  imageId?: string;
  imageTitle?: string;
  content: string;
  isRead: boolean;
  createdAt: string;
  isReel?: boolean;
}


interface NotificationsClientProps {
  initialNotifications: NotificationItem[];
}

export default function NotificationsClient({ initialNotifications }: NotificationsClientProps) {
  const [notifications, setNotifications] = useState<NotificationItem[]>(initialNotifications);
  const router = useRouter();

  // Auto-mark notifications as read on load
  useEffect(() => {
    const hasUnread = notifications.some(n => !n.isRead);
    if (hasUnread) {
      const timer = setTimeout(() => {
        startTransition(async () => {
          const res = await markNotificationsAsReadAction();
          if (res.success) {
            setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
            router.refresh();
          }
        });
      }, 1500); // 1.5 saniye sonra okundu yap ( premium his için )
      return () => clearTimeout(timer);
    }
  }, [notifications, router]);

  const handleMarkAllRead = async () => {
    const res = await markNotificationsAsReadAction();
    if (res.success) {
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      router.refresh();
    }
  };

  const formatTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const hasUnread = notifications.some(n => !n.isRead);

  return (
    <div className={styles.container}>
      <div className={styles.titleRow}>
        <h1 className={styles.title}>Bildirimler</h1>
        <button
          type="button"
          onClick={handleMarkAllRead}
          className={styles.markAllBtn}
          disabled={!hasUnread}
        >
          Tümünü Okundu İşaretle
        </button>
      </div>

      {notifications.length === 0 ? (
        <div className={styles.emptyState}>
          <BellOff size={48} style={{ color: 'var(--color-cream)', marginBottom: '16px' }} />
          <h3 className="font-serif">Bildiriminiz Yok</h3>
          <p style={{ color: 'var(--color-muted)', marginTop: '8px' }}>
            Burada henüz bir hareketlilik yok. Diğer kahve severlerle etkileşime geçerek başlayabilirsiniz!
          </p>
        </div>
      ) : (
        <div className={styles.list}>
          {notifications.map((item) => (
            <div
              key={item.id}
              className={`${styles.notificationCard} ${!item.isRead ? styles.unreadCard : ''}`}
            >
              {item.type === 'like' && (
                <div className={`${styles.iconWrapper} ${styles.iconLike}`}>
                  <Heart size={20} fill="currentColor" />
                </div>
              )}
              {item.type === 'comment' && (
                <div className={`${styles.iconWrapper} ${styles.iconComment}`}>
                  <MessageCircle size={20} fill="currentColor" />
                </div>
              )}
              {item.type === 'follow' && (
                <div className={`${styles.iconWrapper} ${styles.iconFollow}`}>
                  <UserPlus size={20} />
                </div>
              )}
              {item.type === 'message' && (
                <div className={`${styles.iconWrapper} ${styles.iconMessage}`}>
                  <MessageSquare size={20} />
                </div>
              )}
              {item.type === 'favorite' && (
                <div className={`${styles.iconWrapper} ${styles.iconComment}`}>
                  <Bookmark size={20} fill="currentColor" />
                </div>
              )}
              {item.type === 'mention' && (
                <div className={`${styles.iconWrapper} ${styles.iconMention}`}>
                  <AtSign size={20} />
                </div>
              )}

              <div className={styles.contentWrapper}>
                <p className={styles.text}>
                  <LinkNext href={`/profile/${item.senderUsername}`} className={styles.usernameLink}>
                    @{item.senderUsername}
                  </LinkNext>{' '}
                  {item.content}{' '}
                  {(item.type === 'like' || item.type === 'comment' || item.type === 'favorite' || item.type === 'mention') && item.imageId && (
                    <LinkNext href={item.isReel ? `/reels?reelId=${item.imageId}` : `/image/${item.imageId}`} className={styles.targetLink}>
                      "{item.imageTitle || 'görselini'}"
                    </LinkNext>
                  )}
                  {item.type === 'mention' && !item.imageId && (
                    <LinkNext href={`/messages?chat=${item.senderUsername}`} className={styles.targetLink}>
                      (Mesajlaşmaya Git)
                    </LinkNext>
                  )}
                  {item.type === 'message' && (
                    <LinkNext href={`/messages?chat=${item.senderUsername}`} className={styles.targetLink}>
                      (Mesajlaşmaya Git)
                    </LinkNext>
                  )}
                </p>

                <span className={styles.time}>{formatTime(item.createdAt)}</span>
              </div>

              {!item.isRead && <span className={styles.badgeDot} />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
