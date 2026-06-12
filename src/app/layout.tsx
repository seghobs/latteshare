import type { Metadata } from 'next';
import { Playfair_Display, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import Navbar from '@/components/Navbar';
import AdBanner from '@/components/AdBanner';
import { getSession } from '@/lib/actions';
import { readDb } from '@/lib/db';

// Next.js Font Entegrasyonu
const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-display',
  weight: ['400', '600', '700'],
  style: ['normal', 'italic'],
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  weight: ['300', '400', '500', '600', '700', '800'],
});

export const metadata: Metadata = {
  title: 'LatteShare - Modern Resim Yükleme ve Kahve Topluluğu',
  description: 'En şık latte art, taze espresso ve filtre kahve resimlerini paylaşın, beğenin ve keşfedin. Reklam alanları yönetilebilir, modern kahve aromalı resim galerisi.',
  keywords: 'latte art, resim yükleme, kahve galerisi, kahve resimleri, espresso, filtre kahve, admin panel reklam yönetimi',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSession();

  let unreadNotificationsCount = 0;
  let unreadMessagesCount = 0;
  let currentUserAvatarUrl = '';

  if (session) {
    try {
      const db = readDb();
      unreadNotificationsCount = db.notifications?.filter(n => n.userId === session.id && !n.isRead).length || 0;
      unreadMessagesCount = db.messages?.filter(m => m.receiverId === session.id && !m.isRead).length || 0;
      
      const user = db.users.find(u => u.id === session.id);
      if (user?.avatarUrl) {
        currentUserAvatarUrl = user.avatarUrl;
      }
    } catch (err) {
      console.error('Layout badge verileri alınamadı:', err);
    }
  }

  return (
    <html lang="tr" className={`${playfair.variable} ${plusJakarta.variable}`}>
      <body>
        <div style={{ display: 'flex', minHeight: '100vh', width: '100%' }}>
          {/* Sol Sidebar Menü */}
          <Navbar 
            session={session} 
            unreadNotificationsCount={unreadNotificationsCount}
            unreadMessagesCount={unreadMessagesCount}
            avatarUrl={currentUserAvatarUrl}
          />

          {/* Sağ İçerik Alanı */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <main style={{ flex: 1, display: 'flex', flexDirection: 'column', width: '100%', padding: '24px 24px 40px 24px' }}>
              
              {/* Üst Reklam Alanı (Header) */}
              <AdBanner location="header" />

              {/* Sayfa İçeriği */}
              <div style={{ flex: 1, width: '100%' }}>
                {children}
              </div>

              {/* Alt Reklam Alanı (Footer) */}
              <div style={{ marginTop: 'auto', paddingTop: '24px' }}>
                <AdBanner location="footer" />
              </div>

            </main>

            {/* Footer */}
            <footer style={{ 
              borderTop: '1px solid var(--border-color)', 
              padding: '24px', 
              textAlign: 'center', 
              fontSize: '0.9rem', 
              color: 'var(--color-muted)',
              background: 'rgba(78, 54, 41, 0.03)'
            }}>
              <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                <p>© 2026 LatteShare. En lezzetli kahve kareleri için. Tüm Hakları Saklıdır.</p>
                <p style={{ marginLeft: 'auto', opacity: 0.8 }}>Sevgi ve kafein ile tasarlandı ☕</p>
              </div>
            </footer>
          </div>
        </div>
      </body>
    </html>
  );
}
