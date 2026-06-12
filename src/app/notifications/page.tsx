import React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/actions';
import { readDb } from '@/lib/db';
import NotificationsClient from './NotificationsClient';

export const revalidate = 0; // Dynamic rendering

export default async function NotificationsPage() {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  const db = readDb();
  const userNotifications = (db.notifications || [])
    .filter(n => n.userId === session.id)
    .map(n => {
      const img = n.imageId ? db.images.find(i => i.id === n.imageId) : null;
      return {
        ...n,
        isReel: img?.postType === 'reel'
      };
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return <NotificationsClient initialNotifications={userNotifications} />;
}
