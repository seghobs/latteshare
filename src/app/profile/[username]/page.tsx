import React from 'react';
import { notFound } from 'next/navigation';
import { readDb } from '@/lib/db';
import { getSession } from '@/lib/actions';
import ProfileClient from './ProfileClient';

interface PageProps {
  params: Promise<{ username: string }>;
}

export const revalidate = 0; // Her zaman güncel veri

export default async function ProfilePage({ params }: PageProps) {
  const { username } = await params;
  const db = readDb();

  // Profil sahibini bul
  const profileUser = db.users.find(
    u => u.username.toLowerCase() === username.toLowerCase()
  );

  if (!profileUser) {
    notFound();
  }

  const session = await getSession();
  const isOwner = session && session.id === profileUser.id;

  // Engelleme durumlarını kontrol et
  const blockedByMe = session
    ? db.users.find(u => u.id === session.id)?.blockedUsers?.includes(profileUser.id) || false
    : false;
  
  const blockedByThem = session
    ? profileUser.blockedUsers?.includes(session.id) || false
    : false;

  const isBlocked = blockedByMe || blockedByThem;

  // Takip durumunu kontrol et
  const initialIsFollowing = session
    ? profileUser.followers?.includes(session.id) || false
    : false;

  // Kullanıcının paylaştığı resimler (onaylı)
  const userImages = db.images.filter(
    img => img.uploadedBy === profileUser.id && img.status === 'approved'
  );

  // Kullanıcının favorilediği resimler (onaylı)
  const favImages = db.images.filter(
    img => profileUser.favorites?.includes(img.id) && img.status === 'approved'
  );

  // Kullanıcının beğendiği resimler (herkese açık beğenilenler)
  const likedImages = db.images.filter(
    img => img.likedBy?.includes(profileUser.id) && img.status === 'approved'
  );

  // Kullanıcının yazdığı yorumlar (sadece sahibi görebilir)
  const writtenComments: any[] = [];
  db.images.forEach(img => {
    if (img.comments) {
      img.comments.forEach(cmt => {
        if (cmt.userId === profileUser.id) {
          writtenComments.push({
            id: cmt.id,
            imageId: img.id,
            imageTitle: img.title,
            imageUrl: img.url,
            content: cmt.content,
            createdAt: cmt.createdAt,
            isReel: img.postType === 'reel'
          });
        }
      });
    }
  });
  writtenComments.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  // Takipçi ve takip edilen kullanıcıların detay listesi (modal için)
  const followersList = db.users.filter(
    u => profileUser.followers?.includes(u.id)
  ).map(u => ({
    id: u.id,
    username: u.username,
    fullName: u.fullName || '',
    avatarUrl: u.avatarUrl || ''
  }));

  const followingList = db.users.filter(
    u => profileUser.following?.includes(u.id)
  ).map(u => ({
    id: u.id,
    username: u.username,
    fullName: u.fullName || '',
    avatarUrl: u.avatarUrl || ''
  }));

  // Giriş yapmış kullanıcının takip ettiği kişilerin ID listesi
  const currentUserFollowing = session
    ? db.users.find(u => u.id === session.id)?.following || []
    : [];

  // Client bileşenine geçirilecek verileri sadeleştir
  const profileData = {
    id: profileUser.id,
    username: profileUser.username,
    fullName: profileUser.fullName || '',
    bio: profileUser.bio || '',
    avatarUrl: profileUser.avatarUrl || '',
    website: profileUser.website || '',
    followersCount: profileUser.followers?.length || 0,
    followingCount: profileUser.following?.length || 0,
  };

  return (
    <ProfileClient
      profileUser={profileData}
      userImages={userImages}
      favImages={favImages}
      likedImages={likedImages}
      writtenComments={writtenComments}
      followersList={followersList}
      followingList={followingList}
      isOwner={!!isOwner}
      initialIsFollowing={initialIsFollowing}
      blockedByMe={blockedByMe}
      blockedByThem={blockedByThem}
      session={session}
      currentUserFollowing={currentUserFollowing}
    />
  );
}
