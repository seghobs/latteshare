'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { Heart, Film } from 'lucide-react';
import FavoriteButton from '@/components/FavoriteButton';
import styles from '@/app/page.module.css';

interface ExploreReelCardProps {
  image: any;
  isFavorited: boolean;
  initialFavoritesCount: number;
  isLoggedIn: boolean;
  avatarColor: string;
  initials: string;
}

export default function ExploreReelCard({
  image,
  isFavorited,
  initialFavoritesCount,
  isLoggedIn,
  avatarColor,
  initials
}: ExploreReelCardProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseEnter = () => {
    setIsHovered(true);
    if (videoRef.current) {
      videoRef.current.play().catch(err => {
        console.log('Autoplay on hover blocked:', err);
      });
    }
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  };

  return (
    <div 
      className={`${styles.pinterestCard} animate-fade-in`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Absolute Link Cover for the whole card */}
      <Link 
        href={`/reels?reelId=${image.id}`} 
        className={styles.cardLinkOverlay} 
        aria-label={image.description || 'Reels Videosu'} 
      />

      <div className={styles.cardImageWrapper}>
        <video 
          ref={videoRef}
          src={image.url}
          className={styles.cardImage}
          muted
          playsInline
          loop
          preload="metadata"
          style={{ objectFit: 'cover' }}
        />

        {/* Reels Icon Indicator (permanent so user knows it's a video) */}
        <div className={styles.albumIndicator} title="Reels Videosu">
          <Film size={14} />
        </div>

        {/* Hover Overlay */}
        <div className={styles.cardOverlay} style={{ opacity: isHovered ? 1 : 0, pointerEvents: isHovered ? 'auto' : 'none' }}>
          {/* Floating Save Button */}
          <div className={styles.overlayFavorite}>
            <FavoriteButton
              imageId={image.id}
              initialFavorited={isFavorited}
              initialFavoritesCount={initialFavoritesCount}
              isLoggedIn={isLoggedIn}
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
          <Link href={`/profile/${image.uploadedByUsername}`} className={styles.cardUserLink} style={{ zIndex: 3, position: 'relative' }}>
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
}
