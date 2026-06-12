import React, { Suspense } from 'react';
import { readDb } from '@/lib/db';
import { getSession } from '@/lib/actions';
import ReelsClient from './ReelsClient';

export const revalidate = 0; // Disable caching to fetch real-time uploads

export default async function ReelsPage() {
  const session = await getSession();
  const db = readDb();

  // Filter approved Reels
  const reels = db.images.filter(img => img.status === 'approved' && img.postType === 'reel');

  // Map user avatars
  const userAvatars: Record<string, string> = {};
  db.users.forEach(u => {
    if (u.avatarUrl) {
      userAvatars[u.username] = u.avatarUrl;
    }
  });

  // Get current user liked reels list
  const likedReelIds = session 
    ? db.images.filter(img => img.likedBy?.includes(session.id)).map(img => img.id)
    : [];

  // Get current user favorited reels list
  const favoritedReelIds = session
    ? (db.users.find(u => u.id === session.id)?.favorites || [])
    : [];

  // Contacts for Forwarding/Sharing overlay
  const contacts = db.users.map(u => ({
    id: u.id,
    username: u.username,
    fullName: u.fullName || '',
    avatarUrl: u.avatarUrl || ''
  }));

  return (
    <Suspense fallback={
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '80vh',
        color: 'var(--color-muted)'
      }}>
        Reels Yükleniyor...
      </div>
    }>
      <ReelsClient
        reels={reels}
        session={session}
        userAvatars={userAvatars}
        initialLikedReelIds={likedReelIds}
        initialFavoritedReelIds={favoritedReelIds}
        contacts={contacts}
      />
    </Suspense>
  );
}
