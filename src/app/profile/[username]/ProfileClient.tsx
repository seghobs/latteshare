'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Grid,
  Bookmark,
  Settings,
  UserCheck,
  UserPlus,
  Heart,
  MessageCircle,
  Info,
  Edit3,
  X,
  ShieldAlert,
  ThumbsUp,
  Layers,
  Link2,
  Film,
  Play
} from 'lucide-react';
import { toggleFollowAction, updateProfileAction, toggleBlockUserAction, removeFollowerAction } from '@/lib/actions';
import styles from './profile.module.css';

interface ProfileClientProps {
  profileUser: {
    id: string;
    username: string;
    fullName: string;
    bio: string;
    avatarUrl: string;
    website: string;
    followersCount: number;
    followingCount: number;
  };
  userImages: any[];
  favImages: any[];
  likedImages: any[];
  writtenComments: any[];
  followersList: any[];
  followingList: any[];
  isOwner: boolean;
  initialIsFollowing: boolean;
  blockedByMe: boolean;
  blockedByThem: boolean;
  session: {
    id: string;
    username: string;
    role: string;
  } | null;
  currentUserFollowing: string[];
}

export default function ProfileClient({
  profileUser,
  userImages,
  favImages,
  likedImages,
  writtenComments,
  followersList,
  followingList,
  isOwner,
  initialIsFollowing,
  blockedByMe,
  blockedByThem,
  session,
  currentUserFollowing
}: ProfileClientProps) {
  const [activeTab, setActiveTab] = useState<'posts' | 'reels' | 'liked' | 'favorites' | 'comments'>('posts');
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing);
  const [followersCount, setFollowersCount] = useState(profileUser.followersCount);
  const [showEditModal, setShowEditModal] = useState(false);
  const [activeModal, setActiveModal] = useState<'followers' | 'following' | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  // Local Followers List State
  const [localFollowersList, setLocalFollowersList] = useState(followersList);
  // Local Following List State
  const [localFollowingList, setLocalFollowingList] = useState(followingList);
  const [followingCount, setFollowingCount] = useState(profileUser.followingCount);
  const [myFollowingIds, setMyFollowingIds] = useState<string[]>(currentUserFollowing || []);

  const handleRemoveFollower = async (username: string) => {
    if (!confirm(`@${username} kullanıcısını takipçilerinizden kaldırmak istediğinize emin misiniz?`)) {
      return;
    }

    const previousList = localFollowersList;
    setLocalFollowersList(prev => prev.filter(u => u.username !== username));
    setFollowersCount(prev => Math.max(0, prev - 1));

    startTransition(async () => {
      const res = await removeFollowerAction(username);
      if (!res.success) {
        setLocalFollowersList(previousList);
        setFollowersCount(previousList.length);
        alert(res.error || 'Takipçi kaldırılamadı.');
      } else {
        router.refresh();
      }
    });
  };

  const handleFollowToggleInModal = async (targetUserId: string, targetUsername: string) => {
    const isCurrentlyFollowing = myFollowingIds.includes(targetUserId);
    const confirmMsg = isCurrentlyFollowing 
      ? `@${targetUsername} kullanıcısını takipten çıkarmak istediğinize emin misiniz?`
      : `@${targetUsername} kullanıcısını takip etmek istiyor musunuz?`;

    if (isCurrentlyFollowing && !confirm(confirmMsg)) {
      return;
    }

    const previousList = localFollowingList;
    const previousFollowingIds = myFollowingIds;
    const previousFollowingCount = followingCount;

    // Optimistic UI updates
    const nextFollowingIds = isCurrentlyFollowing 
      ? myFollowingIds.filter(id => id !== targetUserId)
      : [...myFollowingIds, targetUserId];
    
    setMyFollowingIds(nextFollowingIds);

    if (isOwner && activeModal === 'following') {
      if (isCurrentlyFollowing) {
        setLocalFollowingList(prev => prev.filter(u => u.id !== targetUserId));
        setFollowingCount(prev => Math.max(0, prev - 1));
      }
    }

    if (targetUserId === profileUser.id) {
      setIsFollowing(!isCurrentlyFollowing);
      setFollowersCount(prev => !isCurrentlyFollowing ? prev + 1 : prev - 1);
    }

    startTransition(async () => {
      const res = await toggleFollowAction(targetUsername);
      if (!res.success) {
        // Revert on error
        setMyFollowingIds(previousFollowingIds);
        if (isOwner && activeModal === 'following') {
          setLocalFollowingList(previousList);
          setFollowingCount(previousFollowingCount);
        }
        if (targetUserId === profileUser.id) {
          setIsFollowing(isCurrentlyFollowing);
          setFollowersCount(prev => isCurrentlyFollowing ? prev + 1 : prev - 1);
        }
        alert(res.error || 'İşlem gerçekleştirilemedi.');
      } else {
        router.refresh();
      }
    });
  };

  // Block State
  const [blockedState, setBlockedState] = useState({
    blockedByMe,
    blockedByThem
  });

  // Form State
  const [fullNameInput, setFullNameInput] = useState(profileUser.fullName);
  const [bioInput, setBioInput] = useState(profileUser.bio);
  const [avatarUrlInput, setAvatarUrlInput] = useState(profileUser.avatarUrl);
  const [websiteInput, setWebsiteInput] = useState(profileUser.website || '');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
      if (!allowedTypes.includes(file.type)) {
        alert('Lütfen sadece JPEG veya PNG formatında bir profil resmi seçin.');
        e.target.value = '';
        return;
      }
      setAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const getInitials = (name: string) => name.substring(0, 2).toUpperCase();

  const getAvatarColor = (name: string) => {
    const colors = [
      '#5c3d2e', // Espresso Dark
      '#865439', // Mocha Medium
      '#c68b59', // Caramel Warm
      '#b85c38', // Coffee Roast
      '#a64b2a', // Amber Roast
      '#6b4f4f'  // Milk Foam Brown
    ];
    let sum = 0;
    for (let i = 0; i < name.length; i++) {
      sum += name.charCodeAt(i);
    }
    return colors[sum % colors.length];
  };

  const handleFollowToggle = () => {
    if (!session) {
      router.push('/login');
      return;
    }

    const nextFollowing = !isFollowing;
    setIsFollowing(nextFollowing);
    setFollowersCount(prev => nextFollowing ? prev + 1 : prev - 1);

    startTransition(async () => {
      const res = await toggleFollowAction(profileUser.username);
      if (!res.success) {
        setIsFollowing(!nextFollowing);
        setFollowersCount(prev => !nextFollowing ? prev + 1 : prev - 1);
        alert(res.error || 'İşlem gerçekleştirilemedi.');
      } else {
        router.refresh();
      }
    });
  };

  const handleBlockToggle = () => {
    if (!session) {
      router.push('/login');
      return;
    }

    const confirmMsg = blockedState.blockedByMe
      ? `@${profileUser.username} kullanıcısının engelini kaldırmak istiyor musunuz?`
      : `@${profileUser.username} kullanıcısını engellemek istiyor musunuz? Bu işlem karşılıklı takipleşmeyi silecektir.`;

    if (confirm(confirmMsg)) {
      startTransition(async () => {
        const res = await toggleBlockUserAction(profileUser.username);
        if (res.success && typeof res.blocked === 'boolean') {
          const isBlocked = res.blocked;
          setBlockedState(prev => ({ ...prev, blockedByMe: isBlocked }));
          if (isBlocked) {
            setIsFollowing(false);
            setFollowersCount(prev => Math.max(0, prev - (isFollowing ? 1 : 0)));
          }
          router.refresh();
        } else {
          alert(res.error || 'İşlem gerçekleştirilemedi.');
        }
      });
    }
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();

    const formData = new FormData();
    formData.append('fullName', fullNameInput);
    formData.append('bio', bioInput);
    formData.append('website', websiteInput);
    if (avatarFile) {
      formData.append('avatarFile', avatarFile);
    } else {
      formData.append('avatarUrl', avatarUrlInput);
    }

    startTransition(async () => {
      const res = await updateProfileAction(null, formData);
      if (res.success) {
        setShowEditModal(false);
        setAvatarFile(null);
        setAvatarPreview(null);
        router.refresh();
      } else {
        alert(res.error || 'Profil güncellenirken bir hata oluştu.');
      }
    });
  };

  // Engellendiyseniz hiçbir profil detayını gösterme
  if (blockedState.blockedByThem) {
    return (
      <div style={{ textAlign: 'center', padding: '100px 24px' }}>
        <ShieldAlert size={48} style={{ color: '#a30000', marginBottom: '16px' }} />
        <h2 className="font-serif">Profil Bulunamadı</h2>
        <p style={{ color: 'var(--color-muted)', marginTop: '8px' }}>
          Engellendiğiniz veya bu hesap sınırlandırıldığı için profile erişemezsiniz.
        </p>
        <Link href="/" className="btn btn-primary" style={{ marginTop: '24px' }}>
          Keşfet'e Dön
        </Link>
      </div>
    );
  }

  const getActiveTabContent = () => {
    if (activeTab === 'posts') {
      return userImages.filter(img => img.postType !== 'reel');
    }
    if (activeTab === 'reels') {
      return userImages.filter(img => img.postType === 'reel');
    }
    if (activeTab === 'liked') return likedImages;
    return favImages; // favorites
  };

  const currentGridImages = getActiveTabContent();

  return (
    <div className={styles.profileContainer}>

      {/* PROFİL KARTI / ÜST BÖLÜM */}
      <header className={`${styles.profileHeader} glass-panel`}>
        {/* Sol Sütun: Profil Resmi */}
        <div 
          className={styles.avatarWrapper}
          onClick={() => isOwner && setShowEditModal(true)}
          style={{ cursor: isOwner ? 'pointer' : 'default' }}
          title={isOwner ? 'Profil Resmini ve Bilgilerini Düzenle' : undefined}
        >
          {profileUser.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img 
              src={profileUser.avatarUrl} 
              alt={profileUser.username} 
              className={styles.profileImage}
            />
          ) : (
            <div 
              className={styles.profileInitials} 
              style={{ backgroundColor: getAvatarColor(profileUser.username) }}
            >
              {getInitials(profileUser.username)}
            </div>
          )}
        </div>

        {/* Sağ Sütun: Kullanıcı Bilgileri */}
        <div className={styles.profileInfo}>
          <div className={styles.nameActionRow}>
            <h2 className={styles.username}>@{profileUser.username}</h2>

            <div className={styles.actionButtons}>
              {isOwner ? (
                <button
                  onClick={() => setShowEditModal(true)}
                  className="btn btn-secondary"
                  style={{ padding: '8px 16px', fontSize: '0.85rem', display: 'flex', gap: '6px' }}
                >
                  <Settings size={15} />
                  Profili Düzenle
                </button>
              ) : (
                <>
                  {/* Engellenmediyse Takip ve Mesaj butonunu göster */}
                  {!blockedState.blockedByMe && (
                    <>
                      <button
                        onClick={handleFollowToggle}
                        disabled={isPending}
                        className={`btn ${isFollowing ? 'btn-secondary' : 'btn-accent'}`}
                        style={{ padding: '8px 20px', fontSize: '0.85rem', display: 'flex', gap: '6px' }}
                      >
                        {isFollowing ? (
                          <>
                            <UserCheck size={15} />
                            Takip Ediliyor
                          </>
                        ) : (
                          <>
                            <UserPlus size={15} />
                            Takip Et
                          </>
                        )}
                      </button>

                      <Link
                        href={`/messages?chat=${profileUser.username}`}
                        className="btn btn-secondary"
                        style={{ padding: '8px 16px', fontSize: '0.85rem', display: 'flex', gap: '6px' }}
                      >
                        <MessageCircle size={15} />
                        Mesaj
                      </Link>
                    </>
                  )}

                  {/* Engelleme butonu */}
                  <button
                    onClick={handleBlockToggle}
                    className={`btn ${blockedState.blockedByMe ? styles.unblockBtn : styles.blockBtn}`}
                    style={{ padding: '8px 16px', fontSize: '0.85rem' }}
                  >
                    {blockedState.blockedByMe ? 'Engeli Kaldır' : 'Engelle'}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* İstatistik Satırı */}
          <div className={styles.statsBar}>
            <div className={styles.statItem}>
              <span className={styles.statVal}>{userImages.length}</span> gönderi
            </div>

            {/* Takipçi / Takip Listesi Modalı için Tetikleyici Butonlar */}
            <button
              onClick={() => !blockedState.blockedByMe && setActiveModal('followers')}
              className={styles.statBtn}
              disabled={blockedState.blockedByMe}
            >
              <span className={styles.statVal}>{followersCount}</span> takipçi
            </button>
            <button 
              onClick={() => !blockedState.blockedByMe && setActiveModal('following')} 
              className={styles.statBtn}
              disabled={blockedState.blockedByMe}
            >
              <span className={styles.statVal}>{followingCount}</span> takip
            </button>
          </div>

          {/* İsim ve Bio */}
          <div className={styles.bioBlock}>
            <h3 className={styles.fullName}>{profileUser.fullName || 'Kahve Sever'}</h3>
            <p className={styles.bioText}>
              {profileUser.bio || 'Henüz bir biyografi eklenmemiş ☕'}
            </p>
            {profileUser.website && (
              <a 
                href={profileUser.website.startsWith('http') ? profileUser.website : `https://${profileUser.website}`}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.websiteLink}
              >
                <Link2 size={14} style={{ marginRight: '6px' }} />
                {profileUser.website.replace(/(^\w+:|^)\/\//, '')}
              </a>
            )}
          </div>
        </div>
      </header>

      {/* DÜZENLEME MODALI */}
      {showEditModal && (
        <div className={styles.modalOverlay}>
          <div className={`${styles.modalContent} glass-panel animate-fade-in`}>
            <div className={styles.modalHeader}>
              <h3 className="font-serif" style={{ fontSize: '1.25rem' }}>Profili Düzenle</h3>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className={styles.closeBtn}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleProfileUpdate} className={styles.editForm}>
              {/* Profil Resmi Yükleme Bölümü */}
              <div className={styles.formGroup} style={{ alignItems: 'center', marginBottom: '8px', gap: '10px' }}>
                <label className={styles.formLabel}>Profil Resmi</label>
                <div className={styles.avatarPreviewWrapper}>
                  {avatarPreview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={avatarPreview} alt="Avatar Önizleme" className={styles.avatarPreviewImage} />
                  ) : avatarUrlInput ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={avatarUrlInput} alt="Mevcut Avatar" className={styles.avatarPreviewImage} />
                  ) : (
                    <div 
                      className={styles.avatarPreviewInitials} 
                      style={{ backgroundColor: getAvatarColor(profileUser.username) }}
                    >
                      {getInitials(profileUser.username)}
                    </div>
                  )}
                </div>
                
                <label className="btn btn-secondary" style={{ cursor: 'pointer', padding: '8px 16px', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  Resim Seç...
                  <input 
                    type="file" 
                    accept="image/jpeg, image/png"
                    onChange={handleAvatarFileChange}
                    style={{ display: 'none' }}
                  />
                </label>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Ad Soyad</label>
                <input
                  type="text"
                  value={fullNameInput}
                  onChange={(e) => setFullNameInput(e.target.value)}
                  className={styles.formInput}
                  placeholder="Ad Soyad girin"
                  maxLength={50}
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Biyografi</label>
                <textarea
                  value={bioInput}
                  onChange={(e) => setBioInput(e.target.value)}
                  className={styles.formTextarea}
                  placeholder="Kendinizden veya kahve tutkunuzdan bahsedin..."
                  rows={4}
                  maxLength={150}
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Web Sitesi (Link)</label>
                <input
                  type="text"
                  value={websiteInput}
                  onChange={(e) => setWebsiteInput(e.target.value)}
                  className={styles.formInput}
                  placeholder="örn. github.com veya cafe.com"
                  maxLength={100}
                />
              </div>

              <div className={styles.formActions}>
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="btn btn-secondary"
                  style={{ padding: '10px 20px', fontSize: '0.9rem' }}
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="btn btn-primary"
                  style={{ padding: '10px 20px', fontSize: '0.9rem' }}
                >
                  Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TAKİPÇİ / TAKİP EDİLEN MODALI */}
      {activeModal && (
        <div className={styles.modalOverlay} onClick={() => setActiveModal(null)}>
          <div className={`${styles.modalContent} glass-panel`} onClick={(e) => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <div className={styles.modalHeader}>
              <h3 className="font-serif" style={{ fontSize: '1.2rem' }}>
                {activeModal === 'followers' ? 'Takipçiler' : 'Takip Edilenler'}
              </h3>
              <button type="button" onClick={() => setActiveModal(null)} className={styles.closeBtn}>
                <X size={20} />
              </button>
            </div>

            <div className={styles.userListScroll}>
              {(activeModal === 'followers' ? localFollowersList : localFollowingList).length === 0 ? (
                <p style={{ textAlign: 'center', color: 'var(--color-muted)', padding: '24px 0', fontSize: '0.9rem' }}>
                  Burada henüz kimse görünmüyor.
                </p>
              ) : (
                (activeModal === 'followers' ? localFollowersList : localFollowingList).map((user) => (
                  <div key={user.id} className={styles.modalUserRow}>
                    <Link
                      href={`/profile/${user.username}`}
                      onClick={() => setActiveModal(null)}
                      className={styles.modalUserLink}
                    >
                      {user.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={user.avatarUrl} alt={user.username} className={styles.tinyAvatarImg} />
                      ) : (
                        <div
                          className={styles.tinyAvatarColor}
                          style={{ backgroundColor: getAvatarColor(user.username) }}
                        >
                          {getInitials(user.username)}
                        </div>
                      )}
                      <div className={styles.modalUserMeta}>
                        <span className={styles.modalUserUsername}>@{user.username}</span>
                        <span className={styles.modalUserFullName}>{user.fullName || 'Kahve Sever'}</span>
                      </div>
                    </Link>

                    {isOwner && activeModal === 'followers' ? (
                      <button
                        type="button"
                        className={styles.removeFollowerBtn}
                        onClick={() => handleRemoveFollower(user.username)}
                        disabled={isPending}
                      >
                        Kaldır
                      </button>
                    ) : (
                      session && session.id !== user.id && (
                        <button
                          type="button"
                          className={myFollowingIds.includes(user.id) ? styles.removeFollowerBtn : 'btn btn-accent'}
                          style={!myFollowingIds.includes(user.id) ? { padding: '6px 12px', fontSize: '0.78rem', borderRadius: '12px', marginLeft: '8px' } : undefined}
                          onClick={() => handleFollowToggleInModal(user.id, user.username)}
                          disabled={isPending}
                        >
                          {myFollowingIds.includes(user.id) ? 'Takipten Çık' : 'Takip Et'}
                        </button>
                      )
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* AKIŞ / İÇERİK ALANI (ENGELLENDİYSE KİLİTLE) */}
      {blockedState.blockedByMe ? (
        <div className={styles.blockedAlertBox}>
          <ShieldAlert size={36} style={{ color: 'var(--color-muted)', marginBottom: '12px' }} />
          <h3 className="font-serif">Bu Kullanıcıyı Engellediniz</h3>
          <p style={{ color: 'var(--color-muted)', fontSize: '0.9rem', marginTop: '6px' }}>
            Kullanıcının paylaşımlarını, beğendiklerini ve etkileşimlerini görmek için engeli kaldırmalısınız.
          </p>
          <button
            onClick={handleBlockToggle}
            className="btn btn-primary"
            style={{ marginTop: '16px', padding: '8px 24px', fontSize: '0.85rem' }}
          >
            Engeli Kaldır
          </button>
        </div>
      ) : (
        <>
          {/* SEKME GEÇİŞLERİ (TABS) */}
          <div className={styles.tabsWrapper}>
            <button
              onClick={() => setActiveTab('posts')}
              className={`${styles.tabBtn} ${activeTab === 'posts' ? styles.activeTab : ''}`}
            >
              <Grid size={16} />
              <span>GÖNDERİLER</span>
            </button>

            <button
              onClick={() => setActiveTab('reels')}
              className={`${styles.tabBtn} ${activeTab === 'reels' ? styles.activeTab : ''}`}
            >
              <Film size={16} />
              <span>REELS</span>
            </button>

            <button
              onClick={() => setActiveTab('liked')}
              className={`${styles.tabBtn} ${activeTab === 'liked' ? styles.activeTab : ''}`}
            >
              <ThumbsUp size={16} />
              <span>BEĞENİLER</span>
            </button>

            {isOwner && (
              <>
                <button
                  onClick={() => setActiveTab('favorites')}
                  className={`${styles.tabBtn} ${activeTab === 'favorites' ? styles.activeTab : ''}`}
                >
                  <Bookmark size={16} />
                  <span>FAVORİLERİM</span>
                </button>
                <button
                  onClick={() => setActiveTab('comments')}
                  className={`${styles.tabBtn} ${activeTab === 'comments' ? styles.activeTab : ''}`}
                >
                  <MessageCircle size={16} />
                  <span>YORUMLARIM</span>
                </button>
              </>
            )}
          </div>

          {/* IZGARA VEYA LİSTE GÖRÜNÜMÜ */}
          <main className={styles.gridContainer}>
            {activeTab === 'comments' ? (
              // 1. Yorumlar Tab İçeriği
              <div className={styles.commentsTabList}>
                {writtenComments.length === 0 ? (
                  <div className={styles.emptyGrid}>
                    <Info size={36} style={{ color: 'var(--color-cream)', marginBottom: '12px' }} />
                    <p style={{ color: 'var(--color-muted)' }}>Henüz hiçbir görsele yorum yazmadınız.</p>
                  </div>
                ) : (
                  writtenComments.map(cmt => (
                    <div key={cmt.id} className={styles.commentTabItem}>
                      <div className={styles.commentTabLeft}>
                        {cmt.isReel ? (
                          <video 
                            src={cmt.imageUrl} 
                            className={styles.commentTabImage} 
                            muted 
                            playsInline 
                            preload="metadata" 
                          />
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={cmt.imageUrl} alt={cmt.imageTitle} className={styles.commentTabImage} />
                        )}
                      </div>
                      <div className={styles.commentTabRight}>
                        <p className={styles.commentTabLinkRow}>
                          Görsel: <Link href={cmt.isReel ? `/reels?reelId=${cmt.imageId}` : `/image/${cmt.imageId}`} className={styles.commentTabImgLink}>{cmt.imageTitle}</Link>
                        </p>
                        <p className={styles.commentTabText}>"{cmt.content}"</p>
                        <span className={styles.commentTabDate}>
                          {new Date(cmt.createdAt).toLocaleDateString('tr-TR', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric'
                          })}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              // 2. Görsel Grid Görünümü (Gönderiler, Beğeniler, Favoriler)
              currentGridImages.length === 0 ? (
                <div className={styles.emptyGrid}>
                  <Info size={36} style={{ color: 'var(--color-cream)', marginBottom: '12px' }} />
                  <p style={{ color: 'var(--color-muted)' }}>
                    {activeTab === 'posts' && 'Paylaşılmış herhangi bir gönderi bulunmuyor.'}
                    {activeTab === 'reels' && 'Paylaşılmış herhangi bir reels bulunmuyor.'}
                    {activeTab === 'liked' && 'Beğenilmiş herhangi bir gönderi bulunmuyor.'}
                    {activeTab === 'favorites' && 'Favorilere eklenmiş herhangi bir gönderi bulunmuyor.'}
                  </p>
                </div>
              ) : (
                <div className={`${styles.instagramGrid} ${activeTab === 'reels' ? styles.reelsGrid : ''}`}>
                  {currentGridImages.map((image) => {
                    const commentCount = image.comments?.length || 0;
                    const isReel = image.postType === 'reel';
                    return (
                      <Link
                        href={isReel ? `/reels?reelId=${image.id}` : `/image/${image.id}`}
                        key={image.id}
                        className={`${styles.gridItem} ${activeTab === 'reels' ? styles.reelGridItem : ''}`}
                      >
                        {isReel ? (
                          <video
                            src={image.url}
                            className={styles.gridImage}
                            muted
                            playsInline
                            preload="metadata"
                          />
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={image.url}
                            alt={image.description || 'Görsel'}
                            className={styles.gridImage}
                            loading="lazy"
                          />
                        )}

                        {image.urls && image.urls.length > 1 && !isReel && (
                          <div className={styles.albumIndicator} title="Çoklu Görsel (Albüm)">
                            <Layers size={14} />
                          </div>
                        )}

                        {isReel && (
                          <div className={styles.albumIndicator} title="Reels Videosu">
                            <Film size={14} />
                          </div>
                        )}

                        {isReel && (
                          <div className={styles.reelViewsOverlay}>
                            <Play size={12} fill="white" />
                            <span>{image.views || 0}</span>
                          </div>
                        )}

                        {/* Hover Overlay Efekti */}
                        <div className={styles.gridOverlay}>
                          <div className={styles.overlayItem}>
                            <Heart size={18} fill="white" />
                            <span>{image.likes || 0}</span>
                          </div>
                          <div className={styles.overlayItem}>
                            <MessageCircle size={18} fill="white" />
                            <span>{commentCount}</span>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )
            )}
          </main>
        </>
      )}

    </div>
  );
}
