import React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/actions';
import { readDb } from '@/lib/db';
import AdminPanel from '@/components/AdminPanel';

export const revalidate = 0; // Her zaman güncel veri gelsin

export default async function AdminPage() {
  const session = await getSession();

  // Yetkisiz erişimleri anasayfaya geri yönlendir
  if (!session || session.role !== 'admin') {
    redirect('/');
  }

  // Veritabanından tüm listeleri oku
  const db = readDb();
  
  // Şifreleri temizleyip güvenlik sağlayarak kullanıcı listesini gönderiyoruz
  const safeUsers = db.users.map(u => ({
    id: u.id,
    username: u.username,
    role: u.role,
    createdAt: u.createdAt
  }));

  const safeSettings = db.settings || {
    siteName: 'LatteShare',
    maxUploadSizeMb: 5,
    registrationEnabled: true
  };

  return (
    <div style={{ padding: '24px 0' }}>
      <AdminPanel 
        initialImages={db.images}
        initialAds={db.ads}
        initialUsers={safeUsers}
        initialSettings={safeSettings}
      />
    </div>
  );
}
