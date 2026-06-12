import React from 'react';
import Link from 'next/link';
import { ArrowLeft, User, Eye, ShieldAlert, MessageCircle } from 'lucide-react';
import { readDb, incrementImageView } from '@/lib/db';
import { getSession } from '@/lib/actions';
import LikeButton from '@/components/LikeButton';
import FavoriteButton from '@/components/FavoriteButton';
import CommentSection from '@/components/CommentSection';
import ImageCarousel from '@/components/ImageCarousel';
import PostActionsMenu from '@/components/PostActionsMenu';
import ShareButton from '@/components/ShareButton';
import { formatText } from '@/lib/textHelper';
import styles from './detail.module.css';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ImageDetailPage({ params }: PageProps) {
  const { id } = await params;

  // Önce izlenmeyi artır
  try {
    incrementImageView(id);
  } catch (error) {
    console.error('İzlenme artırılamadı:', error);
  }

  // Sunucudan güncel veriyi oku
  const db = readDb();
  const image = db.images.find(img => img.id === id);

  if (!image) {
    return (
      <div style={{ textAlign: 'center', padding: '100px 24px' }}>
        <ShieldAlert size={48} style={{ color: '#a30000', marginBottom: '16px' }} />
        <h2 className="font-serif">Görsel Bulunamadı</h2>
        <p style={{ color: 'var(--color-muted)', marginTop: '8px', marginBottom: '24px' }}>
          Aradığınız resim silinmiş veya hiç var olmamış olabilir.
        </p>
        <Link href="/" className="btn btn-primary">
          Galeriye Dön
        </Link>
      </div>
    );
  }

  const session = await getSession();
  const currentUser = session ? db.users.find(u => u.id === session.id) : null;
  const uploader = db.users.find(u => u.id === image.uploadedBy);
  const isBlockedByUploader = uploader?.blockedUsers?.includes(session?.id || '') || false;
  const hasBlockedUploader = currentUser?.blockedUsers?.includes(image.uploadedBy) || false;

  if (isBlockedByUploader || hasBlockedUploader) {
    return (
      <div style={{ textAlign: 'center', padding: '100px 24px' }}>
        <ShieldAlert size={48} style={{ color: '#a30000', marginBottom: '16px' }} />
        <h2 className="font-serif">İçeriğe Erişilemiyor</h2>
        <p style={{ color: 'var(--color-muted)', marginTop: '8px', marginBottom: '24px' }}>
          Engelleme nedeniyle bu görseli ve detaylarını görüntüleme yetkiniz bulunmamaktadır.
        </p>
        <Link href="/" className="btn btn-primary">
          Keşfet'e Dön
        </Link>
      </div>
    );
  }

  const isOwner = !!(session && session.id === image.uploadedBy);
  const isAdmin = !!(session && session.role === 'admin');
  const canDelete = isOwner || isAdmin;

  const isLiked = session ? image.likedBy?.includes(session.id) : false;
  const isFavorited = currentUser?.favorites?.includes(image.id) || false;

  // Yorumlardaki kullanıcıların avatar URL'lerini bul
  const userAvatars: Record<string, string> = {};
  
  if (uploader?.avatarUrl) {
    userAvatars[image.uploadedByUsername] = uploader.avatarUrl;
  }
  
  if (currentUser?.avatarUrl) {
    userAvatars[currentUser.username] = currentUser.avatarUrl;
  }
  
  if (image.comments) {
    for (const comment of image.comments) {
      if (comment.username && !userAvatars[comment.username]) {
        const u = db.users.find(user => user.id === comment.userId);
        if (u?.avatarUrl) {
          userAvatars[comment.username] = u.avatarUrl;
        }
      }
    }
  }

  const dateStr = new Date(image.createdAt).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  return (
    <div className={styles.pageWrapper}>
      <div className={styles.postCard}>
        {/* Instagram Tarzı Kullanıcı Başlığı (Görsel Üstünde) */}
        <div className={styles.userHeader}>
          <div className={styles.userHeaderLeft}>
            <div className={styles.avatarCircle}>
              {uploader?.avatarUrl ? (
                <img 
                  src={uploader.avatarUrl} 
                  alt={image.uploadedByUsername} 
                  style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} 
                />
              ) : (
                <User size={18} />
              )}
            </div>
            <div className={styles.userInfo}>
              <Link href={`/profile/${image.uploadedByUsername}`} className={styles.profileLink}>
                <strong>@{image.uploadedByUsername}</strong>
              </Link>
              <span className={styles.metaTime}>{dateStr}</span>
            </div>
          </div>

          <div className={styles.userHeaderRight}>
            <PostActionsMenu
              imageId={image.id}
              imageUrl={image.url}
              imageTitle={image.title}
              imageDescription={image.description || ''}
              imageStatus={image.status}
              canDelete={canDelete}
              canEdit={isOwner || isAdmin}
              isAdmin={isAdmin || false}
            />
          </div>
        </div>

        {/* Görsel / Carousel */}
        <div className={styles.imageWrapper}>
          <ImageCarousel imageId={image.id} urls={image.urls || [image.url]} title={image.description || 'Görsel'} />
        </div>

        {/* Açıklama Alanı */}
        <div className={styles.descriptionSection}>
          <p className={styles.descriptionText}>
            <Link href={`/profile/${image.uploadedByUsername}`} className={styles.descriptionUsername}>
              @{image.uploadedByUsername}
            </Link>{' '}
            {image.description ? formatText(image.description) : 'Bu görsel için bir açıklama eklenmemiş.'}
          </p>
          <div className={styles.viewsCount}>
            <Eye size={14} style={{ marginRight: '4px' }} />
            <span>{image.views || 0} izlenme</span>
          </div>
        </div>

        {/* Etkileşim Butonları (Beğen, Paylaş, Favori, Yorum Kısayolu) */}
        <div className={styles.actionsRow}>
          <LikeButton
            imageId={image.id}
            initialLikes={image.likes || 0}
            initialLiked={isLiked}
            isLoggedIn={!!session}
          />
          <ShareButton 
            imageId={image.id}
            initialSharesCount={image.shares || 0}
            session={session}
          />
          <FavoriteButton
            imageId={image.id}
            initialFavorited={isFavorited}
            initialFavoritesCount={db.users.filter(u => u.favorites?.includes(image.id)).length}
            isLoggedIn={!!session}
          />
          <a href="#comments-section" className={styles.commentBtn}>
            <MessageCircle size={16} />
            <span>{image.comments?.length || 0} Yorum</span>
          </a>
        </div>

        {/* Yorumlar Bölümü (Post Kartın İçine Taşındı) */}
        <CommentSection 
          imageId={image.id}
          uploaderId={image.uploadedBy}
          uploaderUsername={image.uploadedByUsername}
          initialComments={image.comments || []}
          session={session}
          userAvatars={userAvatars}
        />
      </div>
    </div>
  );
}
