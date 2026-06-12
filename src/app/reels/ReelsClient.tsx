'use client';

import React, { useState, useEffect, useRef, useTransition } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { 
  Heart, 
  MessageCircle, 
  Send, 
  Volume2, 
  VolumeX, 
  Play, 
  Pause, 
  Film, 
  X, 
  Search,
  Upload,
  Bookmark
} from 'lucide-react';
import { 
  toggleLikeAction, 
  sharePostToUsersAction,
  toggleFavoriteAction,
  incrementViewAction
} from '@/lib/actions';
import CommentSection from '@/components/CommentSection';
import styles from './reels.module.css';

interface UserContact {
  id: string;
  username: string;
  fullName: string;
  avatarUrl: string;
}

interface ReelEntry {
  id: string;
  url: string;
  urls?: string[];
  title: string;
  description: string;
  uploadedBy: string;
  uploadedByUsername: string;
  views: number;
  likes: number;
  likedBy: string[];
  createdAt: string;
  comments?: any[];
}

interface ReelsClientProps {
  reels: ReelEntry[];
  session: {
    id: string;
    username: string;
    role: 'user' | 'admin';
  } | null;
  userAvatars: Record<string, string>;
  initialLikedReelIds: string[];
  initialFavoritedReelIds: string[];
  contacts: UserContact[];
}

export default function ReelsClient({
  reels = [],
  session,
  userAvatars = {},
  initialLikedReelIds = [],
  initialFavoritedReelIds = [],
  contacts = []
}: ReelsClientProps) {
  const searchParams = useSearchParams();
  const reelIdParam = searchParams.get('reelId');

  const [activeReelId, setActiveReelId] = useState<string | null>(() => {
    if (reelIdParam && reels.some(r => r.id === reelIdParam)) {
      return reelIdParam;
    }
    return reels[0]?.id || null;
  });
  const [likedReelIds, setLikedReelIds] = useState<string[]>(initialLikedReelIds);
  const [favoritedReelIds, setFavoritedReelIds] = useState<string[]>(initialFavoritedReelIds);
  const [reelLikesCounts, setReelLikesCounts] = useState<Record<string, number>>(() => {
    const counts: Record<string, number> = {};
    reels.forEach(r => { counts[r.id] = r.likes || 0; });
    return counts;
  });
  const [reelViewsCounts, setReelViewsCounts] = useState<Record<string, number>>(() => {
    const counts: Record<string, number> = {};
    reels.forEach(r => { counts[r.id] = r.views || 0; });
    return counts;
  });

  const [isMuted, setIsMuted] = useState(false);
  const [activeCommentsReelId, setActiveCommentsReelId] = useState<string | null>(null);
  
  // Transient play/pause overlays
  const [videoPlayingState, setVideoPlayingState] = useState<Record<string, boolean>>({});
  const [transientOverlay, setTransientOverlay] = useState<Record<string, 'play' | 'pause' | null>>({});

  // Share Forward Modal
  const [forwardModalOpen, setForwardModalOpen] = useState(false);
  const [forwardReel, setForwardReel] = useState<ReelEntry | null>(null);
  const [selectedForwardUsers, setSelectedForwardUsers] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const isScrollingRef = useRef(false);

  // Scroll to active reel on mount if specified via URL query parameter
  useEffect(() => {
    if (reelIdParam && reels.length > 0) {
      const targetIndex = reels.findIndex(r => r.id === reelIdParam);
      if (targetIndex !== -1) {
        const timer = setTimeout(() => {
          const container = containerRef.current;
          if (container) {
            const reelElements = container.querySelectorAll(`.${styles.reelItem}`);
            const targetElement = reelElements[targetIndex] as HTMLElement;
            if (targetElement) {
              container.scrollTo({
                top: targetElement.offsetTop,
                behavior: 'auto'
              });
            }
          }
        }, 100);
        return () => clearTimeout(timer);
      }
    }
  }, [reelIdParam, reels]);

  const viewedReelsRef = useRef<Set<string>>(new Set());

  // Automatically increment view count when activeReelId changes
  useEffect(() => {
    if (activeReelId && !viewedReelsRef.current.has(activeReelId)) {
      viewedReelsRef.current.add(activeReelId);
      setReelViewsCounts(prev => ({
        ...prev,
        [activeReelId]: (prev[activeReelId] || 0) + 1
      }));
      incrementViewAction(activeReelId).catch(err => console.error(err));
    }
  }, [activeReelId]);

  // Mouse Wheel Scroll snapping logic (TikTok-like full video transition on single scroll tick)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      // Prevent default scrolling to handle smooth transition programmatically
      e.preventDefault();

      if (isScrollingRef.current) return;

      const delta = e.deltaY;
      if (Math.abs(delta) < 15) return; // Ignore minor trackpad/mouse drifts

      const reelElements = container.querySelectorAll(`.${styles.reelItem}`);
      if (reelElements.length === 0) return;

      const currentIndex = reels.findIndex(r => r.id === activeReelId);
      if (currentIndex === -1) return;

      let targetIndex = currentIndex;
      if (delta > 0) {
        if (currentIndex < reels.length - 1) {
          targetIndex = currentIndex + 1;
        }
      } else {
        if (currentIndex > 0) {
          targetIndex = currentIndex - 1;
        }
      }

      if (targetIndex !== currentIndex) {
        const targetElement = reelElements[targetIndex] as HTMLElement;
        if (targetElement) {
          isScrollingRef.current = true;
          
          container.scrollTo({
            top: targetElement.offsetTop,
            behavior: 'smooth'
          });

          // Lock scroll wheel input for 650ms to allow smooth snap animation to finish
          setTimeout(() => {
            isScrollingRef.current = false;
          }, 650);
        }
      }
    };

    container.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      container.removeEventListener('wheel', handleWheel);
    };
  }, [reels, activeReelId]);

  // IntersectionObserver to autoplay/pause visible Reels
  useEffect(() => {
    if (reels.length === 0) return;

    const observerOptions = {
      root: containerRef.current,
      rootMargin: '0px',
      threshold: 0.6,
    };

    const handleIntersection = (entries: IntersectionObserverEntry[]) => {
      entries.forEach(entry => {
        const video = entry.target as HTMLVideoElement;
        const reelId = video.dataset.reelId;

        if (entry.isIntersecting) {
          video.play().then(() => {
            if (reelId) {
              setVideoPlayingState(prev => ({ ...prev, [reelId]: true }));
            }
          }).catch(err => {
            console.log('Autoplay blocked by browser policy:', err);
            if (reelId) {
              setVideoPlayingState(prev => ({ ...prev, [reelId]: false }));
            }
          });
          if (reelId) {
            setActiveReelId(reelId);
          }
        } else {
          video.pause();
          if (reelId) {
            setVideoPlayingState(prev => ({ ...prev, [reelId]: false }));
          }
        }
      });
    };

    const observer = new IntersectionObserver(handleIntersection, observerOptions);

    Object.values(videoRefs.current).forEach(video => {
      if (video) observer.observe(video);
    });

    return () => {
      observer.disconnect();
    };
  }, [reels]);

  // Click on video plays/pauses
  const handleVideoClick = (reelId: string) => {
    const video = videoRefs.current[reelId];
    if (!video) return;

    if (video.paused) {
      video.play().catch(() => {});
      setVideoPlayingState(prev => ({ ...prev, [reelId]: true }));
      triggerTransientOverlay(reelId, 'play');
    } else {
      video.pause();
      setVideoPlayingState(prev => ({ ...prev, [reelId]: false }));
      triggerTransientOverlay(reelId, 'pause');
    }
  };

  const triggerTransientOverlay = (reelId: string, action: 'play' | 'pause') => {
    setTransientOverlay(prev => ({ ...prev, [reelId]: action }));
    setTimeout(() => {
      setTransientOverlay(prev => ({ ...prev, [reelId]: null }));
    }, 600);
  };

  // Optimistic Like Handler
  const handleLikeReel = async (reelId: string) => {
    if (!session) {
      alert('Reels beğenmek için giriş yapmalısınız.');
      return;
    }

    const isLiked = likedReelIds.includes(reelId);
    const nextLiked = isLiked 
      ? likedReelIds.filter(id => id !== reelId)
      : [...likedReelIds, reelId];
    
    setLikedReelIds(nextLiked);
    setReelLikesCounts(prev => ({
      ...prev,
      [reelId]: prev[reelId] + (isLiked ? -1 : 1)
    }));

    const res = await toggleLikeAction(reelId);
    if (!res.success) {
      // rollback on error
      setLikedReelIds(isLiked ? [...nextLiked, reelId] : likedReelIds.filter(id => id !== reelId));
      setReelLikesCounts(prev => ({
        ...prev,
        [reelId]: prev[reelId] + (isLiked ? 1 : -1)
      }));
      alert(res.error || 'İşlem başarısız.');
    }
  };

  // Optimistic Favorite Handler
  const handleFavoriteReel = async (reelId: string) => {
    if (!session) {
      alert('Reels kaydetmek için giriş yapmalısınız.');
      return;
    }

    const isFav = favoritedReelIds.includes(reelId);
    const nextFav = isFav 
      ? favoritedReelIds.filter(id => id !== reelId)
      : [...favoritedReelIds, reelId];
    
    setFavoritedReelIds(nextFav);

    const res = await toggleFavoriteAction(reelId);
    if (!res.success) {
      // rollback on error
      setFavoritedReelIds(isFav ? [...nextFav, reelId] : favoritedReelIds.filter(id => id !== reelId));
      alert(res.error || 'İşlem başarısız.');
    }
  };

  // Share Share / Forward Actions
  const handleOpenForwardModal = (reel: ReelEntry) => {
    setForwardReel(reel);
    setSelectedForwardUsers([]);
    setForwardModalOpen(true);
  };

  const handleForwardReel = async () => {
    if (!forwardReel || selectedForwardUsers.length === 0 || isPending) return;

    startTransition(async () => {
      const res = await sharePostToUsersAction(forwardReel.id, selectedForwardUsers);
      if (res.success) {
        setForwardModalOpen(false);
        setForwardReel(null);
        setSelectedForwardUsers([]);
        alert('Reel sohbette başarıyla paylaşıldı!');
      } else {
        alert(res.error || 'Paylaşılamadı.');
      }
    });
  };

  // Avatar helper methods
  const getInitials = (name: string) => name.substring(0, 2).toUpperCase();

  const getAvatarColor = (name: string) => {
    const colors = ['#5c3d2e', '#865439', '#c68b59', '#b85c38', '#a64b2a', '#6b4f4f'];
    let sum = 0;
    for (let i = 0; i < name.length; i++) {
      sum += name.charCodeAt(i);
    }
    return colors[sum % colors.length];
  };

  return (
    <div className={styles.reelsContainer}>
      
      {reels.length === 0 ? (
        <div className={styles.emptyState}>
          <Film size={48} style={{ color: 'var(--color-cream)' }} />
          <h3 className={styles.emptyTitle}>Henüz Reels Yok</h3>
          <p className={styles.emptyDesc}>
            Paylaşılan video Reels bulunamadı. İlk eğlenceli dikey video döngüsünü paylaşmaya ne dersiniz?
          </p>
          <Link href="/upload" className="btn btn-primary" style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
            <Upload size={16} />
            <span>İlk Reels Paylaş</span>
          </Link>
        </div>
      ) : (
        <div ref={containerRef} className={styles.reelsFeed}>
          {reels.map((reel) => {
            const isLiked = likedReelIds.includes(reel.id);
            const likesCount = reelLikesCounts[reel.id];
            const commentsCount = reel.comments?.length || 0;
            const uploaderAvatar = userAvatars[reel.uploadedByUsername];

            return (
              <div key={reel.id} className={styles.reelItem}>
                
                {/* Video Container (Snaps to 9:16 vertical window) */}
                <div className={styles.videoWrapper}>
                  <video
                    ref={el => { videoRefs.current[reel.id] = el; }}
                    data-reel-id={reel.id}
                    src={reel.url}
                    className={styles.videoPlayer}
                    loop
                    muted={isMuted}
                    playsInline
                    onClick={() => handleVideoClick(reel.id)}
                  />

                  {/* Volume Controller Mute/Unmute */}
                  <div className={styles.volumeBtn}>
                    <button 
                      type="button" 
                      onClick={() => setIsMuted(prev => !prev)}
                      className={styles.volBtn}
                      title={isMuted ? "Sesi Aç" : "Sesi Kıs"}
                    >
                      {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                    </button>
                  </div>

                  {/* Transient Play/Pause Overlay animations */}
                  {transientOverlay[reel.id] === 'play' && (
                    <div className={styles.playPauseIndicator}>
                      <Play size={24} fill="#ffffff" />
                    </div>
                  )}
                  {transientOverlay[reel.id] === 'pause' && (
                    <div className={styles.playPauseIndicator}>
                      <Pause size={24} fill="#ffffff" />
                    </div>
                  )}

                  {/* Right Action Icons Overlay panel */}
                  <div className={styles.rightOverlay}>
                    {/* Like Action button */}
                    <div className={styles.overlayAction}>
                      <button
                        type="button"
                        onClick={() => handleLikeReel(reel.id)}
                        className={`${styles.actionBtn} ${isLiked ? styles.actionBtnActiveHeart : ''}`}
                        title="Beğen"
                      >
                        <Heart size={20} fill={isLiked ? "#ffffff" : "none"} />
                      </button>
                      <span className={styles.actionCount}>{likesCount}</span>
                    </div>

                    {/* Comments Action button */}
                    <div className={styles.overlayAction}>
                      <button
                        type="button"
                        onClick={() => setActiveCommentsReelId(prev => prev === reel.id ? null : reel.id)}
                        className={`${styles.actionBtn} ${activeCommentsReelId === reel.id ? styles.actionBtnActive : ''}`}
                        title="Yorumlar"
                      >
                        <MessageCircle size={20} />
                      </button>
                      <span className={styles.actionCount}>{commentsCount}</span>
                    </div>

                    {/* Bookmark/Save Action button */}
                    <div className={styles.overlayAction}>
                      <button
                        type="button"
                        onClick={() => handleFavoriteReel(reel.id)}
                        className={`${styles.actionBtn} ${favoritedReelIds.includes(reel.id) ? styles.actionBtnActive : ''}`}
                        title="Kaydet"
                      >
                        <Bookmark size={20} fill={favoritedReelIds.includes(reel.id) ? "#ffffff" : "none"} />
                      </button>
                    </div>

                    {/* Direct Share / Forward Action button */}
                    <div className={styles.overlayAction}>
                      <button
                        type="button"
                        onClick={() => handleOpenForwardModal(reel)}
                        className={styles.actionBtn}
                        title="Paylaş (İleri Gönder)"
                      >
                        <Send size={20} />
                      </button>
                    </div>
                  </div>

                  {/* Bottom Creator Username & Caption overlay */}
                  <div className={styles.bottomOverlay}>
                    <div className={styles.userRow}>
                      {uploaderAvatar ? (
                        <img src={uploaderAvatar} alt={reel.uploadedByUsername} className={styles.userAvatar} />
                      ) : (
                        <div 
                          className={styles.userAvatarColor} 
                          style={{ backgroundColor: getAvatarColor(reel.uploadedByUsername) }}
                        >
                          {getInitials(reel.uploadedByUsername)}
                        </div>
                      )}
                      <Link href={`/profile/${reel.uploadedByUsername}`} className={styles.username}>
                        @{reel.uploadedByUsername}
                      </Link>
                    </div>
                    {reel.description && (
                      <p className={styles.caption}>{reel.description}</p>
                    )}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px', fontSize: '0.78rem', color: 'rgba(255, 255, 255, 0.8)', textShadow: '0 1px 2px rgba(0, 0, 0, 0.8)' }}>
                      <Play size={12} fill="currentColor" style={{ flexShrink: 0 }} />
                      <span>{reelViewsCounts[reel.id] || 0} izlenme</span>
                    </div>
                  </div>
                </div>

                {/* Comments Overlay Drawer Panel */}
                {activeCommentsReelId === reel.id && (
                  <aside className={styles.commentsDrawer}>
                    <div className={styles.drawerHeader}>
                      <h3 className={styles.drawerTitle}>Yorumlar</h3>
                      <button 
                        type="button" 
                        onClick={() => setActiveCommentsReelId(null)}
                        className={styles.closeDrawerBtn}
                      >
                        <X size={18} />
                      </button>
                    </div>
                    <div className={styles.drawerContent}>
                      <CommentSection
                        imageId={reel.id}
                        uploaderId={reel.uploadedBy}
                        uploaderUsername={reel.uploadedByUsername}
                        initialComments={reel.comments || []}
                        session={session}
                        userAvatars={userAvatars}
                      />
                    </div>
                  </aside>
                )}

              </div>
            );
          })}
        </div>
      )}

      {/* Share Forward Modal */}
      <ForwardModal
        isOpen={forwardModalOpen}
        onClose={() => setForwardModalOpen(false)}
        post={forwardReel}
        contacts={contacts}
        selectedUsers={selectedForwardUsers}
        onSelectUser={(username) => {
          setSelectedForwardUsers(prev => 
            prev.includes(username)
              ? prev.filter(u => u !== username)
              : [...prev, username]
          );
        }}
        onSend={handleForwardReel}
        isPending={isPending}
        getAvatarColor={getAvatarColor}
        getInitials={getInitials}
      />

    </div>
  );
}

// SHARED FORWARD MODAL (Simplified local modal implementation)
interface ForwardModalProps {
  isOpen: boolean;
  onClose: () => void;
  post: any;
  contacts: any[];
  selectedUsers: string[];
  onSelectUser: (username: string) => void;
  onSend: () => void;
  isPending: boolean;
  getAvatarColor: (name: string) => string;
  getInitials: (name: string) => string;
}

function ForwardModal({
  isOpen,
  onClose,
  post,
  contacts,
  selectedUsers,
  onSelectUser,
  onSend,
  isPending,
  getAvatarColor,
  getInitials
}: ForwardModalProps) {
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
    }
  }, [isOpen]);

  if (!isOpen || !post) return null;

  const filteredContacts = contacts.filter((user) => 
    user.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (user.fullName && user.fullName.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        zIndex: 2000,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '20px',
        backdropFilter: 'blur(4px)'
      }}
      onClick={onClose}
    >
      <div 
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: '400px',
          padding: '24px',
          borderRadius: 'var(--radius-lg)',
          backgroundColor: 'var(--bg-surface)',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: 'var(--shadow-xl)',
          border: '1px solid var(--border-color)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px', marginBottom: '12px' }}>
          <h3 style={{ fontSize: '1.2rem', margin: 0, fontWeight: 700, color: 'var(--color-dark-roast)' }}>Reel Paylaş</h3>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-muted)', padding: '4px' }}>
            <X size={20} />
          </button>
        </div>

        {/* Mini Preview */}
        <div style={{ display: 'flex', gap: '12px', padding: '12px', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--bg-base)', alignItems: 'center', marginBottom: '12px' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: 'var(--radius-sm)', backgroundColor: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            <video src={post.url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} muted />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', textAlign: 'left' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--color-latte)' }}>@{post.uploadedByUsername}</span>
            <span style={{ fontSize: '0.78rem', color: 'var(--color-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '240px' }}>{post.description || 'Reels Videosu'}</span>
          </div>
        </div>

        {/* Search */}
        <div style={{ marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: 'var(--bg-base)', padding: '8px 14px', borderRadius: '20px', border: '1px solid var(--border-color)' }}>
            <Search size={14} style={{ color: 'var(--color-muted)' }} />
            <input 
              type="text" 
              placeholder="Alıcı ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '0.82rem', width: '100%', color: 'var(--color-dark-roast)' }}
            />
          </div>
        </div>

        {/* List */}
        <div style={{ maxHeight: '200px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', paddingRight: '4px' }}>
          {filteredContacts.length === 0 ? (
            <p style={{ textAlign: 'center', color: 'var(--color-muted)', padding: '24px 0', fontSize: '0.9rem' }}>
              Sonuç bulunamadı.
            </p>
          ) : (
            filteredContacts.map((user) => {
              const isSelected = selectedUsers.includes(user.username);
              return (
                <div key={user.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {user.avatarUrl ? (
                      <img src={user.avatarUrl} alt={user.username} style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }} />
                    ) : (
                      <div 
                        style={{ backgroundColor: getAvatarColor(user.username), width: '32px', height: '32px', borderRadius: '50%', color: '#fff', fontSize: '0.75rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', textTransform: 'uppercase' }}
                      >
                        {getInitials(user.username)}
                      </div>
                    )}
                    <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                      <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-dark-roast)' }}>@{user.username}</span>
                      <span style={{ fontSize: '0.72rem', color: 'var(--color-muted)' }}>{user.fullName || 'Kahve Sever'}</span>
                    </div>
                  </div>
                  
                  <button
                    type="button"
                    style={{
                      backgroundColor: isSelected ? 'var(--color-latte)' : 'var(--color-foam)',
                      border: '1px solid var(--border-color)',
                      color: isSelected ? '#ffffff' : 'var(--color-dark-roast)',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      padding: '6px 12px',
                      borderRadius: '12px',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      outline: 'none'
                    }}
                    onClick={() => onSelectUser(user.username)}
                  >
                    {isSelected ? 'Seçildi' : 'Seç'}
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px', borderTop: '1px solid var(--border-color)', paddingTop: '12px' }}>
          <button 
            type="button" 
            onClick={onClose} 
            className="btn btn-secondary"
            style={{ padding: '8px 16px', fontSize: '0.85rem' }}
          >
            İptal
          </button>
          <button 
            type="button" 
            disabled={selectedUsers.length === 0 || isPending}
            onClick={onSend}
            className="btn btn-accent"
            style={{ padding: '8px 16px', fontSize: '0.85rem' }}
          >
            Gönder
          </button>
        </div>
      </div>
    </div>
  );
}
