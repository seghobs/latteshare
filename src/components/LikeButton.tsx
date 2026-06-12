'use client';

import React, { useState, useTransition, useEffect } from 'react';
import { Heart } from 'lucide-react';
import { toggleLikeAction } from '@/lib/actions';
import { useRouter } from 'next/navigation';

interface LikeButtonProps {
  imageId: string;
  initialLikes: number;
  initialLiked: boolean;
  isLoggedIn: boolean;
}

export default function LikeButton({ imageId, initialLikes, initialLiked, isLoggedIn }: LikeButtonProps) {
  const [likes, setLikes] = useState(initialLikes);
  const [liked, setLiked] = useState(initialLiked);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  useEffect(() => {
    const handleExternalLike = () => {
      if (!isLoggedIn) {
        router.push('/login');
        return;
      }
      if (!liked) {
        setLiked(true);
        setLikes(prev => prev + 1);
        
        toggleLikeAction(imageId).then(res => {
          if (!res.success) {
            setLiked(false);
            setLikes(prev => prev - 1);
          }
        });
      }
    };

    window.addEventListener(`like-image-${imageId}`, handleExternalLike);
    return () => window.removeEventListener(`like-image-${imageId}`, handleExternalLike);
  }, [imageId, liked, isLoggedIn, router]);

  const handleLike = async (e: React.MouseEvent) => {
    e.preventDefault(); // Kartın tıklanıp detay sayfasına gitmesini engelle
    e.stopPropagation();

    if (!isLoggedIn) {
      router.push('/login');
      return;
    }

    // İyimser arayüz güncellemesi (Optimistic UI)
    const nextLiked = !liked;
    const previousLiked = liked;
    const previousLikesCount = likes;

    setLiked(nextLiked);
    setLikes(prev => nextLiked ? prev + 1 : prev - 1);

    startTransition(async () => {
      const res = await toggleLikeAction(imageId);
      if (!res.success) {
        // Hata durumunda eski değerlere geri dön
        setLiked(previousLiked);
        setLikes(previousLikesCount);
      }
    });
  };

  return (
    <button 
      onClick={handleLike}
      disabled={isPending}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        background: 'none',
        border: 'none',
        color: liked ? '#e63946' : 'var(--color-muted)',
        cursor: 'pointer',
        fontSize: '0.85rem',
        fontWeight: 600,
        padding: '6px 12px',
        borderRadius: '20px',
        backgroundColor: liked ? 'rgba(230, 57, 70, 0.08)' : 'rgba(78, 54, 41, 0.04)',
        transition: 'all 0.2s ease',
        outline: 'none'
      }}
    >
      <Heart 
        size={16} 
        fill={liked ? '#e63946' : 'none'} 
        style={{
          transform: liked ? 'scale(1.15)' : 'scale(1)',
          transition: 'transform 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
        }}
      />
      <span>{likes}</span>
    </button>
  );
}
