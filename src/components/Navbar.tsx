'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Coffee, 
  Compass, 
  User, 
  MessageSquare, 
  Bell, 
  Upload, 
  Shield, 
  LogIn, 
  UserPlus, 
  LogOut, 
  ChevronLeft, 
  ChevronRight,
  Film
} from 'lucide-react';
import { logoutAction, SessionData } from '@/lib/actions';
import styles from './Navbar.module.css';

interface NavbarProps {
  session: SessionData | null;
  unreadNotificationsCount: number;
  unreadMessagesCount: number;
  avatarUrl?: string;
}

export default function Navbar({ 
  session, 
  unreadNotificationsCount, 
  unreadMessagesCount,
  avatarUrl
}: NavbarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('navbar_collapsed');
      if (saved === 'true') {
        setCollapsed(true);
      }
    }
  }, []);

  const toggleCollapse = () => {
    const nextState = !collapsed;
    setCollapsed(nextState);
    localStorage.setItem('navbar_collapsed', String(nextState));
  };

  const getInitials = (name: string) => name.substring(0, 2).toUpperCase();

  const getAvatarColor = (name: string) => {
    const colors = [
      '#5c3d2e', '#865439', '#c68b59', '#b85c38', '#a64b2a', '#6b4f4f'
    ];
    let sum = 0;
    for (let i = 0; i < name.length; i++) {
      sum += name.charCodeAt(i);
    }
    return colors[sum % colors.length];
  };

  return (
    <aside className={`${styles.sidebar} ${collapsed ? styles.collapsed : ''} glass-panel`}>
      {/* Top Header: Logo & Toggle */}
      <div className={styles.sidebarHeader}>
        <Link href="/" className={styles.logo}>
          <Coffee className={styles.logoIcon} size={28} />
          {!collapsed && <span className="font-serif">LatteShare</span>}
        </Link>
        <button 
          type="button" 
          onClick={toggleCollapse} 
          className={styles.toggleBtn}
          title={collapsed ? "Genişlet" : "Daralt"}
        >
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>

      {/* Nav Menu Links */}
      <nav className={styles.navMenu}>
        <Link 
          href="/" 
          className={`${styles.navLink} ${pathname === '/' ? styles.activeLink : ''}`}
        >
          <Compass size={22} />
          {!collapsed && <span>Keşfet</span>}
        </Link>

        <Link 
          href="/reels" 
          className={`${styles.navLink} ${pathname.startsWith('/reels') ? styles.activeLink : ''}`}
        >
          <Film size={22} />
          {!collapsed && <span>Reels</span>}
        </Link>

        {session && (
          <Link 
            href={`/profile/${session.username}`} 
            className={`${styles.navLink} ${pathname.startsWith(`/profile/${session.username}`) ? styles.activeLink : ''}`}
          >
            <User size={22} />
            {!collapsed && <span>Profilim</span>}
          </Link>
        )}

        {session && (
          <Link 
            href="/messages" 
            className={`${styles.navLink} ${pathname.startsWith('/messages') ? styles.activeLink : ''}`}
          >
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <MessageSquare size={22} />
              {unreadMessagesCount > 0 && (
                <span className={`${styles.badge} ${collapsed ? styles.collapsedBadge : ''}`}>
                  {unreadMessagesCount}
                </span>
              )}
            </div>
            {!collapsed && <span>Mesajlar</span>}
          </Link>
        )}

        {session && (
          <Link 
            href="/notifications" 
            className={`${styles.navLink} ${pathname.startsWith('/notifications') ? styles.activeLink : ''}`}
          >
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Bell size={22} />
              {unreadNotificationsCount > 0 && (
                <span className={`${styles.badge} ${collapsed ? styles.collapsedBadge : ''}`}>
                  {unreadNotificationsCount}
                </span>
              )}
            </div>
            {!collapsed && <span>Bildirimler</span>}
          </Link>
        )}

        {session && (
          <Link 
            href="/upload" 
            className={`${styles.navLink} ${pathname === '/upload' ? styles.activeLink : ''}`}
          >
            <Upload size={22} />
            {!collapsed && <span>Paylaşım Yap</span>}
          </Link>
        )}

        {session?.role === 'admin' && (
          <Link 
            href="/admin" 
            className={`${styles.navLink} ${pathname.startsWith('/admin') ? styles.activeLink : ''}`}
          >
            <Shield size={22} />
            {!collapsed && <span>Yönetici</span>}
          </Link>
        )}
      </nav>

      {/* Bottom Auth Card */}
      <div className={styles.authSection}>
        {session ? (
          <div className={`${styles.userInfo} ${collapsed ? styles.collapsedUserInfo : ''}`}>
            {/* Profil Bilgisi Satırı */}
            <div className={styles.profileRow}>
              <Link 
                href={`/profile/${session.username}`}
                className={styles.avatarLink}
              >
                {avatarUrl ? (
                  <img 
                    src={avatarUrl} 
                    alt={session.username} 
                    className={styles.avatarImage}
                  />
                ) : (
                  <div 
                    className={styles.avatarColor}
                    style={{ backgroundColor: getAvatarColor(session.username) }}
                  >
                    {getInitials(session.username)}
                  </div>
                )}
              </Link>

              {!collapsed && (
                <div className={styles.userMeta}>
                  <Link href={`/profile/${session.username}`} className={styles.userName}>
                    @{session.username}
                  </Link>
                  <span className={styles.roleBadge}>
                    {session.role === 'admin' ? 'Yönetici' : 'Üye'}
                  </span>
                </div>
              )}
            </div>

            {/* Çıkış Yap Butonu */}
            <form action={logoutAction} style={{ width: '100%' }}>
              <button 
                type="submit" 
                className={styles.logoutBtn} 
                title="Çıkış Yap"
              >
                <LogOut size={20} />
                {!collapsed && <span>Çıkış Yap</span>}
              </button>
            </form>
          </div>
        ) : (
          <div className={`${styles.loggedOutBox} ${collapsed ? styles.collapsedLoggedOut : ''}`}>
            <Link 
              href="/login" 
              className={collapsed ? styles.collapsedAuthBtn : "btn btn-secondary"}
              style={collapsed ? { padding: '8px' } : { width: '100%', justifyContent: 'center', display: 'flex', gap: '8px' }}
              title="Giriş Yap"
            >
              <LogIn size={20} />
              {!collapsed && <span>Giriş Yap</span>}
            </Link>
            
            <Link 
              href="/register" 
              className={collapsed ? styles.collapsedAuthBtn : "btn btn-primary"}
              style={collapsed ? { padding: '8px' } : { width: '100%', justifyContent: 'center', display: 'flex', gap: '8px' }}
              title="Kayıt Ol"
            >
              <UserPlus size={20} />
              {!collapsed && <span>Kayıt Ol</span>}
            </Link>
          </div>
        )}
      </div>
    </aside>
  );
}
