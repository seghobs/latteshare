import React from 'react';
import Link from 'next/link';
import { readDb } from '@/lib/db';
import { getSession } from '@/lib/actions';
import LikeButton from '@/components/LikeButton';
import FavoriteButton from '@/components/FavoriteButton';
import AdBanner from '@/components/AdBanner';
import { Eye, Heart, Calendar, Image as ImageIcon, Layers } from 'lucide-react';
import ExploreReelCard from '@/components/ExploreReelCard';
import styles from './page.module.css';

export const revalidate = 0; // Her yüklemede en güncel veriyi çek

interface PageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function HomePage({ searchParams }: PageProps) {
  const { q } = await searchParams;
  const db = readDb();
  const session = await getSession();

  const approvedImages = db.images.filter(img => {
    if (img.status !== 'approved') return false;
    if (q) {
      const query = decodeURIComponent(q).toLowerCase();
      // Supports searching uploader username, description tags, or title details
      return (
        img.description.toLowerCase().includes(query) ||
        img.title.toLowerCase().includes(query) ||
        img.uploadedByUsername.toLowerCase().includes(query)
      );
    }
    return true;
  });

  // Topluluk İstatistikleri
  const allApproved = db.images.filter(img => img.status === 'approved');
  const totalUploads = allApproved.length;
  const totalLikes = allApproved.reduce((sum, img) => sum + (img.likes || 0), 0);
  const totalViews = allApproved.reduce((sum, img) => sum + (img.views || 0), 0);
  const totalMembers = db.users.length;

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

  const currentUser = session ? db.users.find(u => u.id === session.id) : null;

  return (
    <div>
      {/* Karşılama Alanı (Hero) */}
      <section className={styles.hero}>
        <h1 className={styles.heroTitle}>
          Kahvenin <span className="font-serif" style={{ color: 'var(--color-latte)' }}>En Estetik</span> Hali
        </h1>
        <p className={styles.heroSubtitle}>
          Latte art çalışmalarınızı, kahve köşelerinizi ve taze çekilmiş kahve karelerinizi paylaşın. 
          Kahve severlerin sıcacık dijital buluşma noktası.
        </p>
        {!session && (
          <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
            <Link href="/register" className="btn btn-accent">
              Aramıza Katıl
            </Link>
            <Link href="/login" className="btn btn-secondary">
              Giriş Yap
            </Link>
          </div>
        )}
      </section>

      {/* Hakkımızda & Topluluk İstatistikleri Yatay Panel */}
      <div className={`${styles.horizontalStatsBanner} glass-panel`}>
        <div className={styles.bannerAbout}>
          <h3 className="font-serif" style={{ fontSize: '1.25rem', marginBottom: '6px' }}>Köpüklü LatteShare</h3>
          <p style={{ fontSize: '0.88rem', lineHeight: '1.5', color: 'var(--color-muted)', margin: 0 }}>
            LatteShare, kahvenin görsel sanatını kutlayan sıcacık bir dijital topluluktur. Burada latte desenleri, espresso akışları ve kahve köşeleri paylaşılır.
          </p>
        </div>
        <div className={styles.bannerStats}>
          <div className={styles.bannerStatItem}>
            <span className={styles.bannerStatVal}>{totalUploads}</span>
            <span className={styles.bannerStatLabel}>görsel</span>
          </div>
          <div className={styles.bannerStatItem}>
            <span className={styles.bannerStatVal}>{totalLikes}</span>
            <span className={styles.bannerStatLabel}>beğeni</span>
          </div>
          <div className={styles.bannerStatItem}>
            <span className={styles.bannerStatVal}>{totalViews}</span>
            <span className={styles.bannerStatLabel}>izlenme</span>
          </div>
          <div className={styles.bannerStatItem}>
            <span className={styles.bannerStatVal}>{totalMembers}</span>
            <span className={styles.bannerStatLabel}>üye</span>
          </div>
        </div>
      </div>

      {/* Keşfet Akışı (Pinterest Masonry) */}
      <section className={styles.discoverSection}>
        <h2 className={styles.sectionTitle}>Keşfet</h2>
        
        {approvedImages.length === 0 ? (
          <div className={styles.emptyState}>
            <ImageIcon size={48} style={{ color: 'var(--color-cream)', marginBottom: '16px' }} />
            <h3>Henüz Görsel Yok</h3>
            <p style={{ color: 'var(--color-muted)', marginTop: '8px', marginBottom: '20px' }}>
              Keşfet akışımız henüz boş. İlk kahve paylaşımını siz yapmak ister misiniz?
            </p>
            <Link href="/upload" className="btn btn-primary">
              İlk Paylaşımı Yap
            </Link>
          </div>
        ) : (
          <div className={styles.pinterestGrid}>
            {approvedImages.flatMap((image, index) => {
              const isFavorited = currentUser?.favorites?.includes(image.id) || false;
              const avatarColor = getAvatarColor(image.uploadedByUsername);
              const initials = getInitials(image.uploadedByUsername);
              const favoritesCount = db.users.filter(u => u.favorites?.includes(image.id)).length;

              const card = image.postType === 'reel' ? (
                <ExploreReelCard
                  key={image.id}
                  image={image}
                  isFavorited={isFavorited}
                  initialFavoritesCount={favoritesCount}
                  isLoggedIn={!!session}
                  avatarColor={avatarColor}
                  initials={initials}
                />
              ) : (
                <div key={image.id} className={`${styles.pinterestCard} animate-fade-in`}>
                  {/* Absolute Link Cover for the whole card */}
                  <Link href={`/image/${image.id}`} className={styles.cardLinkOverlay} aria-label={image.description || 'Görsel'} />

                  <div className={styles.cardImageWrapper}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img 
                       src={image.url} 
                       alt={image.description || 'Görsel'} 
                       className={styles.cardImage}
                       loading="lazy"
                    />
                    
                    {image.urls && image.urls.length > 1 && (
                      <div className={styles.albumIndicator} title="Çoklu Görsel (Albüm)">
                        <Layers size={14} />
                      </div>
                    )}
                    
                    {/* Hover Overlay */}
                    <div className={styles.cardOverlay}>
                      {/* Floating Save Button */}
                      <div className={styles.overlayFavorite}>
                        <FavoriteButton
                          imageId={image.id}
                          initialFavorited={isFavorited}
                          initialFavoritesCount={favoritesCount}
                          isLoggedIn={!!session}
                          showCount={false}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Detaylar (Aşağıda) */}
                  <div className={styles.pinterestCardDetails}>
                    <p className={styles.pinterestCardDescription}>
                      {image.description || 'Açıklama yok'}
                    </p>
                    
                    <div className={styles.pinterestCardUser}>
                      <Link href={`/profile/${image.uploadedByUsername}`} className={styles.cardUserLink}>
                        <div 
                          className={styles.tinyAvatar} 
                          style={{ backgroundColor: avatarColor }}
                        >
                          {initials}
                        </div>
                        <span>@{image.uploadedByUsername}</span>
                      </Link>
                      
                      <span className={styles.cardLikesCount}>
                        <Heart size={12} fill="var(--color-muted)" style={{ color: 'var(--color-muted)' }} />
                        {image.likes || 0}
                      </span>
                    </div>
                  </div>
                </div>
              );

              if (index === 2) {
                return [
                  card,
                  <div key="grid-sponsored-ad" className={styles.pinterestAdCard}>
                    <AdBanner location="grid" />
                  </div>
                ];
              }
              return [card];
            })}
          </div>
        )}
      </section>
    </div>
  );
}
