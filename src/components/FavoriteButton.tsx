'use client';

import React, { useState, useTransition } from 'react';
import { Bookmark } from 'lucide-react';
import { toggleFavoriteAction } from '@/lib/actions';
import { useRouter } from 'next/navigation';
import styles from './FavoriteButton.module.css';

interface FavoriteButtonProps {
  imageId: string;
  initialFavorited: boolean;
  initialFavoritesCount: number;
  isLoggedIn: boolean;
  showCount?: boolean;
}

export default function FavoriteButton({ 
  imageId, 
  initialFavorited, 
  initialFavoritesCount, 
  isLoggedIn,
  showCount = true
}: FavoriteButtonProps) {
  const [favorited, setFavorited] = useState(initialFavorited);
  const [favoritesCount, setFavoritesCount] = useState(initialFavoritesCount);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleFavorite = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isLoggedIn) {
      router.push('/login');
      return;
    }

    const nextFavorited = !favorited;
    const previousFavorited = favorited;
    const previousCount = favoritesCount;

    setFavorited(nextFavorited);
    setFavoritesCount(prev => nextFavorited ? prev + 1 : prev - 1);

    startTransition(async () => {
      const res = await toggleFavoriteAction(imageId);
      if (!res.success) {
        setFavorited(previousFavorited);
        setFavoritesCount(previousCount);
        alert(res.error || 'İşlem gerçekleştirilemedi.');
      }
    });
  };

  return (
    <button 
      onClick={handleFavorite}
      disabled={isPending}
      className={`${styles.favBtn} ${favorited ? styles.favorited : ''}`}
      title={favorited ? 'Favorilerden Çıkar' : 'Favorilere Ekle'}
      type="button"
      style={!showCount ? { padding: '6px', borderRadius: '50%' } : undefined}
    >
      <Bookmark 
        size={16} 
        fill={favorited ? 'var(--color-latte)' : 'none'} 
        className={styles.bookmarkIcon}
      />
      {showCount && <span>{favoritesCount}</span>}
    </button>
  );
}
