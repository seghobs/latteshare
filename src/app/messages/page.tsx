import React from 'react';
import { redirect } from 'next/navigation';
import { readDb } from '@/lib/db';
import { getSession } from '@/lib/actions';
import DirectMessagesClient from './DirectMessagesClient';

interface PageProps {
  searchParams: Promise<{ chat?: string }>;
}

export const revalidate = 0; // Canlı veri için cache kapat

export default async function MessagesPage({ searchParams }: PageProps) {
  const session = await getSession();

  if (!session) {
    redirect('/login');
  }

  const { chat } = await searchParams;
  const db = readDb();
  const currentUser = db.users.find(u => u.id === session.id);

  if (!currentUser) {
    redirect('/login');
  }

  // Tüm mesajlar arasından bu kullanıcının olanları bul ve konuşma ortaklarına göre grupla
  const userMessages = db.messages ? db.messages.filter(
    msg => msg.senderId === session.id || msg.receiverId === session.id
  ) : [];

  // Konuşma geçmişlerini grupla
  const conversationsMap = new Map<string, {
    username: string;
    lastMessage: string;
    timestamp: string;
  }>();

  userMessages.forEach(msg => {
    const isSender = msg.senderId === session.id;
    const partnerId = isSender ? msg.receiverId : msg.senderId;
    const partnerUsername = isSender ? msg.receiverUsername : msg.senderUsername;

    const existing = conversationsMap.get(partnerId);
    if (!existing || new Date(msg.createdAt) > new Date(existing.timestamp)) {
      conversationsMap.set(partnerId, {
        username: partnerUsername,
        lastMessage: msg.content,
        timestamp: msg.createdAt
      });
    }
  });

  // Sıralanmış konuşma listesi (En son mesaj atılan en üstte)
  const conversationList = Array.from(conversationsMap.entries()).map(([partnerId, data]) => {
    // Profil resmini/ismini veritabanından çek
    const userInDb = db.users.find(u => u.id === partnerId);
    return {
      id: partnerId,
      username: data.username,
      fullName: userInDb?.fullName || '',
      avatarUrl: userInDb?.avatarUrl || '',
      lastMessage: data.lastMessage,
      timestamp: data.timestamp
    };
  }).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  // Yeni konuşma başlatmak için uygun kullanıcı listesi (Engellenenler ve Kendisi hariç)
  const availableUsers = db.users
    .filter(u => u.id !== session.id)
    .filter(u => {
      // Engel ilişkisini kontrol et
      const blockedByMe = currentUser.blockedUsers?.includes(u.id);
      const blockedByThem = u.blockedUsers?.includes(currentUser.id);
      return !blockedByMe && !blockedByThem;
    })
    .map(u => ({
      id: u.id,
      username: u.username,
      fullName: u.fullName || '',
      avatarUrl: u.avatarUrl || ''
    }));

  // Giriş yapmış kullanıcının beğendiği resimlerin ID listesi
  const likedImageIds = db.images
    .filter(img => img.likedBy?.includes(currentUser.id))
    .map(img => img.id);

  return (
    <DirectMessagesClient
      session={session}
      currentUserAvatarUrl={currentUser.avatarUrl || ''}
      initialConversations={conversationList}
      contacts={availableUsers}
      initialChatPartner={chat}
      likedImageIds={likedImageIds}
      initialBlockedUserIds={currentUser.blockedUsers || []}
    />
  );
}
