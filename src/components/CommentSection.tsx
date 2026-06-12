'use client';

import React, { useState, useTransition, useEffect } from 'react';
import Link from 'next/link';
import { 
  ThumbsUp, 
  Heart, 
  Pin, 
  Trash2, 
  CornerDownRight, 
  MessageSquare, 
  ChevronDown, 
  ChevronUp, 
  Sparkles,
  ArrowUpDown
} from 'lucide-react';
import { 
  addCommentAction, 
  deleteCommentAction, 
  likeCommentAction, 
  heartCommentAction, 
  pinCommentAction,
  getUsersForMentionAction
} from '@/lib/actions';
import { formatText } from '@/lib/textHelper';
import styles from './CommentSection.module.css';

interface CommentSectionProps {
  imageId: string;
  uploaderId: string;
  uploaderUsername: string;
  initialComments: any[];
  session: {
    id: string;
    username: string;
    role: 'user' | 'admin';
  } | null;
  userAvatars?: Record<string, string>;
}

export default function CommentSection({ 
  imageId, 
  uploaderId, 
  uploaderUsername,
  initialComments = [], 
  session,
  userAvatars = {}
}: CommentSectionProps) {
  const [comments, setComments] = useState(initialComments);
  const [sortBy, setSortBy] = useState<'likes' | 'newest'>('likes');
  const [isPending, startTransition] = useTransition();

  // Yorum Ekleme Form Durumları
  const [mainCommentText, setMainCommentText] = useState('');

  // Yanıt Verme Form Durumları
  const [replyingToCommentId, setReplyingToCommentId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyToUsername, setReplyToUsername] = useState<string | null>(null);

  // Açık/Kapalı Yanıt Grupları (Expanded parent comment IDs)
  const [expandedParentIds, setExpandedParentIds] = useState<string[]>([]);

  // --- MENTION AUTOCOMPLETE STATE ---
  const [allUsers, setAllUsers] = useState<{ username: string; fullName: string; avatarUrl: string }[]>([]);
  const [mentionSuggestions, setMentionSuggestions] = useState<{ username: string; fullName: string; avatarUrl: string }[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestionQuery, setSuggestionQuery] = useState('');
  const [suggestionStartIndex, setSuggestionStartIndex] = useState(0);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(0);
  const [activeInputType, setActiveInputType] = useState<'main' | 'reply' | null>(null);

  const mainInputRef = React.useRef<HTMLTextAreaElement>(null);
  const replyInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (session) {
      getUsersForMentionAction().then(res => {
        if (res.success && res.users) {
          setAllUsers(res.users);
        }
      });
    }
  }, [session]);

  const checkMention = (text: string, cursorPosition: number, inputType: 'main' | 'reply') => {
    const textBeforeCursor = text.slice(0, cursorPosition);
    const match = textBeforeCursor.match(/@([a-zA-Z0-9_ğüşıöçĞÜŞİÖÇ]*)$/);
    
    if (match) {
      const query = match[1].toLowerCase();
      const startIndex = cursorPosition - match[0].length;
      
      const filtered = allUsers.filter(u => 
        u.username.toLowerCase().includes(query) || 
        (u.fullName && u.fullName.toLowerCase().includes(query))
      );
      
      setMentionSuggestions(filtered);
      setSuggestionQuery(query);
      setSuggestionStartIndex(startIndex);
      setShowSuggestions(filtered.length > 0);
      setActiveSuggestionIndex(0);
      setActiveInputType(inputType);
    } else {
      setShowSuggestions(false);
      setActiveInputType(null);
    }
  };

  const selectUser = (username: string) => {
    if (activeInputType === 'main') {
      const text = mainCommentText;
      const before = text.slice(0, suggestionStartIndex);
      const after = text.slice(mainInputRef.current?.selectionStart || 0);
      const newText = before + `@${username} ` + after;
      setMainCommentText(newText);
      setShowSuggestions(false);
      setActiveInputType(null);
      
      setTimeout(() => {
        if (mainInputRef.current) {
          mainInputRef.current.focus();
          const newPos = before.length + username.length + 2;
          mainInputRef.current.setSelectionRange(newPos, newPos);
        }
      }, 50);
    } else if (activeInputType === 'reply') {
      const text = replyText;
      const before = text.slice(0, suggestionStartIndex);
      const after = text.slice(replyInputRef.current?.selectionStart || 0);
      const newText = before + `@${username} ` + after;
      setReplyText(newText);
      setShowSuggestions(false);
      setActiveInputType(null);
      
      setTimeout(() => {
        if (replyInputRef.current) {
          replyInputRef.current.focus();
          const newPos = before.length + username.length + 2;
          replyInputRef.current.setSelectionRange(newPos, newPos);
        }
      }, 50);
    }
  };

  const handleReplyKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (showSuggestions && activeInputType === 'reply') {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveSuggestionIndex(prev => (prev + 1) % mentionSuggestions.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveSuggestionIndex(prev => (prev - 1 + mentionSuggestions.length) % mentionSuggestions.length);
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (mentionSuggestions[activeSuggestionIndex]) {
          selectUser(mentionSuggestions[activeSuggestionIndex].username);
        }
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowSuggestions(false);
        setActiveInputType(null);
        return;
      }
    }
  };

  const renderMentionDropdown = (inputType: 'main' | 'reply') => {
    if (!showSuggestions || activeInputType !== inputType || mentionSuggestions.length === 0) {
      return null;
    }

    return (
      <div className={styles.mentionDropdown}>
        {mentionSuggestions.map((user, idx) => (
          <button
            key={user.username}
            type="button"
            className={`${styles.mentionItem} ${idx === activeSuggestionIndex ? styles.mentionItemActive : ''}`}
            onMouseDown={() => selectUser(user.username)}
          >
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.username} className={styles.mentionAvatar} />
            ) : (
              <div 
                className={styles.mentionAvatar} 
                style={{ backgroundColor: getAvatarColor(user.username) }}
              >
                {getInitials(user.username)}
              </div>
            )}
            <div className={styles.mentionInfo}>
              <span className={styles.mentionUsername}>@{user.username}</span>
              {user.fullName && <span className={styles.mentionFullName}>{user.fullName}</span>}
            </div>
          </button>
        ))}
      </div>
    );
  };

  // --- YARDIMCI METOTLAR ---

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

  const timeAgo = (dateStr: string) => {
    const now = new Date();
    const date = new Date(dateStr);
    const diffMs = now.getTime() - date.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHr = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHr / 24);

    if (diffSec < 60) return 'şimdi';
    if (diffMin < 60) return `${diffMin} d. önce`;
    if (diffHr < 24) return `${diffHr} sa. önce`;
    return `${diffDay} gün önce`;
  };

  const toggleExpandReplies = (parentId: string) => {
    setExpandedParentIds(prev => 
      prev.includes(parentId) 
        ? prev.filter(id => id !== parentId) 
        : [...prev, parentId]
    );
  };

  // --- ACTIONS HANDLERS ---

  // Ana Yorum Ekleme
  const handleAddMainCommentSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!mainCommentText.trim() || isPending) return;

    const text = mainCommentText;
    setMainCommentText('');

    startTransition(async () => {
      const res = await addCommentAction(imageId, text);
      if (res.success && res.comment) {
        setComments(prev => [...prev, res.comment]);
      } else {
        alert(res.error || 'Yorum eklenemedi.');
      }
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (showSuggestions && activeInputType === 'main') {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveSuggestionIndex(prev => (prev + 1) % mentionSuggestions.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveSuggestionIndex(prev => (prev - 1 + mentionSuggestions.length) % mentionSuggestions.length);
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (mentionSuggestions[activeSuggestionIndex]) {
          selectUser(mentionSuggestions[activeSuggestionIndex].username);
        }
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowSuggestions(false);
        setActiveInputType(null);
        return;
      }
    }

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleAddMainCommentSubmit(e);
    }
  };

  // Yanıt Ekleme (Reply to parent)
  const handleAddReplySubmit = async (e: React.FormEvent, parentId: string) => {
    e.preventDefault();
    if (!replyText.trim() || isPending) return;

    const text = replyText;
    const targetRepUser = replyToUsername;

    // Durumları temizle
    setReplyText('');
    setReplyingToCommentId(null);
    setReplyToUsername(null);

    // Yanıt grubunu otomatik olarak genişlet
    if (!expandedParentIds.includes(parentId)) {
      setExpandedParentIds(prev => [...prev, parentId]);
    }

    startTransition(async () => {
      const res = await addCommentAction(imageId, text, parentId, targetRepUser || undefined);
      if (res.success && res.comment) {
        setComments(prev => [...prev, res.comment]);
      } else {
        alert(res.error || 'Yanıt eklenemedi.');
      }
    });
  };

  // Yorum Beğenme (Optimistik güncelleme yapılabilir, şimdilik direkt state eşitlemesi yapıyoruz)
  const handleLikeComment = async (commentId: string) => {
    if (!session) {
      alert('Yorumları beğenmek için giriş yapmalısınız.');
      return;
    }

    startTransition(async () => {
      const res = await likeCommentAction(imageId, commentId);
      if (res.success) {
        setComments(prev => prev.map(c => 
          c.id === commentId 
            ? { ...c, likes: res.likes, likedBy: res.liked ? [...(c.likedBy || []), session.id] : (c.likedBy || []).filter((id: string) => id !== session.id) }
            : c
        ));
      }
    });
  };

  // Yazar Kalplemesi (Heart Comment by Owner)
  const handleHeartComment = async (commentId: string) => {
    startTransition(async () => {
      const res = await heartCommentAction(imageId, commentId);
      if (res.success) {
        setComments(prev => prev.map(c => 
          c.id === commentId 
            ? { ...c, isHeartedByOwner: res.isHeartedByOwner }
            : c
        ));
      }
    });
  };

  // Yorum Sabitleme (Pin Comment by Owner)
  const handlePinComment = async (commentId: string) => {
    startTransition(async () => {
      const res = await pinCommentAction(imageId, commentId);
      if (res.success) {
        setComments(prev => prev.map(c => {
          if (c.id === commentId) {
            return { ...c, isPinned: res.isPinned };
          } else {
            // Başka bir yorum sabitlenmişse onu kaldır
            return c.parentId ? c : { ...c, isPinned: false };
          }
        }));
      }
    });
  };

  // Yorum Silme
  const handleDeleteComment = async (commentId: string) => {
    if (!confirm('Bu yorumu silmek istediğinize emin misiniz?')) return;

    startTransition(async () => {
      const res = await deleteCommentAction(imageId, commentId);
      if (res.success) {
        // Ana yorum silindiğinde yanıtları da yerel state'ten temizle
        const commentToDelete = comments.find(c => c.id === commentId);
        if (commentToDelete && !commentToDelete.parentId) {
          setComments(prev => prev.filter(c => c.id !== commentId && c.parentId !== commentId));
        } else {
          setComments(prev => prev.filter(c => c.id !== commentId));
        }
      } else {
        alert(res.error || 'Yorum silinemedi.');
      }
    });
  };

  // Yorumları Ayır & Sırala
  const topLevelComments = comments.filter(c => !c.parentId);
  const replies = comments.filter(c => !!c.parentId);

  const sortedTopLevel = [...topLevelComments].sort((a, b) => {
    // Sabitlenmiş yorum her zaman en üstte durur
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;

    if (sortBy === 'likes') {
      return (b.likes || 0) - (a.likes || 0);
    } else {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
  });

  return (
    <div id="comments-section" className={styles.commentsSection}>
      
      {/* BAŞLIK & SIRALAMA SEKMESİ */}
      <div className={styles.sectionHeader}>
        <h3 className={styles.commentsTitle}>
          <MessageSquare size={18} />
          {comments.length} Yorum
        </h3>
        
        {comments.length > 0 && (
          <div className={styles.sortSelector}>
            <ArrowUpDown size={14} />
            <select 
              value={sortBy} 
              onChange={(e) => setSortBy(e.target.value as any)}
              className={styles.sortSelect}
            >
              <option value="likes">En Beğenilenler</option>
              <option value="newest">En Yeni</option>
            </select>
          </div>
        )}
      </div>

      {/* YORUM LİSTESİ */}
      <div className={styles.commentsList}>
        {sortedTopLevel.length === 0 ? (
          <p className={styles.noComments}>Henüz hiç yorum yapılmamış. İlk yorumu sen yap!</p>
        ) : (
          sortedTopLevel.map(comment => {
            const commentReplies = replies.filter(r => r.parentId === comment.id);
            // Yanıtları kronolojik (eski tarihten yeniye) sıralarız ki sohbet akışı korunsun
            const sortedReplies = [...commentReplies].sort(
              (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
            );

            const isLiked = session ? comment.likedBy?.includes(session.id) : false;
            const isUploader = session && session.id === uploaderId;
            const canDelete = session && (
              session.id === comment.userId || 
              session.id === uploaderId || 
              session.role === 'admin'
            );

            return (
              <div key={comment.id} className={`${styles.commentWrapper} ${comment.isPinned ? styles.pinnedComment : ''}`}>
                
                {/* Sabitlendi Rozeti */}
                {comment.isPinned && (
                  <div className={styles.pinnedBadge}>
                    <Pin size={12} className={styles.pinnedIcon} />
                    <span>@{uploaderUsername} tarafından sabitlendi</span>
                  </div>
                )}

                <div className={styles.commentBody}>
                  {/* Sol Avatar */}
                  {userAvatars[comment.username] ? (
                    <img 
                      src={userAvatars[comment.username]} 
                      alt={comment.username} 
                      className={styles.commentAvatar} 
                      style={{ objectFit: 'cover' }}
                    />
                  ) : (
                    <div 
                      className={styles.commentAvatar} 
                      style={{ backgroundColor: getAvatarColor(comment.username) }}
                    >
                      {getInitials(comment.username)}
                    </div>
                  )}

                  {/* Sağ İçerik Alanı */}
                  <div className={styles.commentContentWrapper}>
                    <div className={styles.commentMeta}>
                      <Link href={`/profile/${comment.username}`} className={styles.commentAuthor}>
                        @{comment.username}
                      </Link>
                      {comment.userId === uploaderId && (
                        <span className={styles.creatorBadge} title="Bu görseli paylaşan yazar">Görsel Sahibi</span>
                      )}
                      <span className={styles.commentTime}>{timeAgo(comment.createdAt)}</span>
                    </div>

                    <p className={styles.commentText}>{formatText(comment.content)}</p>

                    {/* Yorum Eylemleri (Like, Reply, Owner Heart, Pin, Delete) */}
                    <div className={styles.commentActions}>
                      <button 
                        type="button" 
                        onClick={() => handleLikeComment(comment.id)}
                        className={`${styles.actionBtn} ${isLiked ? styles.activeLike : ''}`}
                        title="Beğen"
                      >
                        <ThumbsUp size={14} />
                        <span className={styles.actionVal}>{comment.likes || 0}</span>
                      </button>

                      {session && (
                        <button 
                          type="button" 
                          onClick={() => {
                            setReplyingToCommentId(comment.id);
                            setReplyToUsername(comment.username);
                            setReplyText('');
                          }}
                          className={styles.actionBtnText}
                        >
                          Yanıtla
                        </button>
                      )}

                      {/* Creator Heart Göstergesi */}
                      {comment.isHeartedByOwner && (
                        <div className={styles.heartedIndicator} title={`@${uploaderUsername} kalpledi`}>
                          {userAvatars[uploaderUsername] ? (
                            <img 
                              src={userAvatars[uploaderUsername]} 
                              alt={uploaderUsername} 
                              className={styles.heartedAvatar} 
                              style={{ objectFit: 'cover' }}
                            />
                          ) : (
                            <div className={styles.heartedAvatar} style={{ backgroundColor: getAvatarColor(uploaderUsername) }}>
                              {getInitials(uploaderUsername)}
                            </div>
                          )}
                          <Heart size={10} className={styles.heartMini} />
                        </div>
                      )}

                      {/* Creator Ayrıcalıklı Eylemleri */}
                      {isUploader && (
                        <>
                           <button 
                             type="button" 
                             onClick={() => handlePinComment(comment.id)}
                             className={`${styles.actionBtn} ${comment.isPinned ? styles.activePin : ''}`}
                             title={comment.isPinned ? "Sabitlemeyi Kaldır" : "Sabitle"}
                           >
                             <Pin size={14} />
                           </button>

                           <button 
                             type="button" 
                             onClick={() => handleHeartComment(comment.id)}
                             className={`${styles.actionBtn} ${comment.isHeartedByOwner ? styles.activeHeart : ''}`}
                             title="Kalple"
                           >
                             <Heart size={14} />
                           </button>
                        </>
                      )}

                      {/* Silme Seçeneği */}
                      {canDelete && (
                        <button 
                          type="button" 
                          onClick={() => handleDeleteComment(comment.id)}
                          className={`${styles.actionBtn} ${styles.deleteBtn}`}
                          title="Yorumu Sil"
                          style={{ marginLeft: 'auto' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* YANIT EKLEME FORMU (İndented) */}
                {replyingToCommentId === comment.id && (
                  <form 
                    onSubmit={(e) => handleAddReplySubmit(e, comment.id)} 
                    className={styles.replyForm}
                  >
                    <div className={styles.replyFormWrapper}>
                      {renderMentionDropdown('reply')}
                      <div className={styles.replyArrow}>
                        <CornerDownRight size={14} />
                      </div>
                      {userAvatars[session!.username] ? (
                        <img 
                          src={userAvatars[session!.username]} 
                          alt={session!.username} 
                          className={styles.replyAvatar} 
                          style={{ objectFit: 'cover' }}
                        />
                      ) : (
                        <div 
                          className={styles.replyAvatar} 
                          style={{ backgroundColor: getAvatarColor(session!.username) }}
                        >
                          {getInitials(session!.username)}
                        </div>
                      )}
                      <div className={styles.replyInputs}>
                        <input
                          ref={replyInputRef}
                          type="text"
                          className={styles.replyInput}
                          placeholder={`@${replyToUsername} kullanıcısına yanıt verin...`}
                          value={replyText}
                          onChange={(e) => {
                            setReplyText(e.target.value);
                            checkMention(e.target.value, e.target.selectionStart || 0, 'reply');
                          }}
                          onKeyDown={handleReplyKeyDown}
                          onClick={(e) => {
                            const target = e.target as HTMLInputElement;
                            checkMention(target.value, target.selectionStart || 0, 'reply');
                          }}
                          onKeyUp={(e) => {
                            const target = e.target as HTMLInputElement;
                            checkMention(target.value, target.selectionStart || 0, 'reply');
                          }}
                          onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                          autoFocus
                          maxLength={300}
                        />
                        <div className={styles.replyButtons}>
                          <button 
                            type="button" 
                            onClick={() => {
                              setReplyingToCommentId(null);
                              setReplyToUsername(null);
                              setReplyText('');
                            }}
                            className="btn btn-secondary"
                            style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                          >
                            İptal
                          </button>
                          <button 
                            type="submit" 
                            disabled={!replyText.trim() || isPending}
                            className="btn btn-primary"
                            style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                          >
                            Yanıtla
                          </button>
                        </div>
                      </div>
                    </div>
                  </form>
                )}

                {/* YANITLAR LİSTESİ (REPLIES LIST - Indented & Toggleable) */}
                {commentReplies.length > 0 && (
                  <div className={styles.repliesBlock}>
                    <button 
                      type="button" 
                      onClick={() => toggleExpandReplies(comment.id)}
                      className={styles.toggleRepliesBtn}
                    >
                      {expandedParentIds.includes(comment.id) ? (
                        <>
                          <ChevronUp size={16} />
                          <span>Yanıtları gizle</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown size={16} />
                          <span>{commentReplies.length} yanıtı görüntüle</span>
                        </>
                      )}
                    </button>

                    {expandedParentIds.includes(comment.id) && (
                      <div className={styles.repliesList}>
                        {sortedReplies.map(reply => {
                          const isReplyLiked = session ? reply.likedBy?.includes(session.id) : false;
                          const canDeleteReply = session && (
                            session.id === reply.userId || 
                            session.id === uploaderId || 
                            session.role === 'admin'
                          );

                          return (
                            <div key={reply.id} className={styles.replyItem}>
                              {/* Sol Avatar */}
                              {userAvatars[reply.username] ? (
                                <img 
                                  src={userAvatars[reply.username]} 
                                  alt={reply.username} 
                                  className={styles.replyAvatar} 
                                  style={{ width: '28px', height: '28px', objectFit: 'cover' }}
                                />
                              ) : (
                                <div 
                                  className={styles.replyAvatar} 
                                  style={{ backgroundColor: getAvatarColor(reply.username), width: '28px', height: '28px', fontSize: '0.75rem' }}
                                >
                                  {getInitials(reply.username)}
                                </div>
                              )}

                              {/* Sağ İçerik */}
                              <div className={styles.replyContentWrapper}>
                                <div className={styles.replyMeta}>
                                  <Link href={`/profile/${reply.username}`} className={styles.replyAuthor}>
                                    @{reply.username}
                                  </Link>
                                  {reply.userId === uploaderId && (
                                    <span className={styles.creatorBadge}>Görsel Sahibi</span>
                                  )}
                                  <span className={styles.replyTime}>{timeAgo(reply.createdAt)}</span>
                                </div>

                                <p className={styles.replyText}>
                                  {reply.replyToUsername && (
                                    <span className={styles.replyMention}>@{reply.replyToUsername}</span>
                                  )}
                                  {' '}{formatText(reply.content)}
                                </p>

                                {/* Yanıt Eylemleri */}
                                <div className={styles.replyActions}>
                                  <button 
                                    type="button" 
                                    onClick={() => handleLikeComment(reply.id)}
                                    className={`${styles.actionBtn} ${isReplyLiked ? styles.activeLike : ''}`}
                                  >
                                    <ThumbsUp size={12} />
                                    <span className={styles.actionVal}>{reply.likes || 0}</span>
                                  </button>

                                  {session && (
                                    <button 
                                      type="button" 
                                      onClick={() => {
                                        setReplyingToCommentId(comment.id); // Yanıt yine ana yoruma eklenir
                                        setReplyToUsername(reply.username);  // Ancak etiket bu reply yazarınadır
                                        setReplyText('');
                                      }}
                                      className={styles.actionBtnText}
                                      style={{ fontSize: '0.78rem' }}
                                    >
                                      Yanıtla
                                    </button>
                                  )}

                                  {/* Yazar Kalbi Indicator */}
                                  {reply.isHeartedByOwner && (
                                    <div className={styles.heartedIndicator} title={`@${uploaderUsername} kalpledi`}>
                                      {userAvatars[uploaderUsername] ? (
                                        <img 
                                          src={userAvatars[uploaderUsername]} 
                                          alt={uploaderUsername} 
                                          className={styles.heartedAvatar} 
                                          style={{ width: '16px', height: '16px', objectFit: 'cover' }}
                                        />
                                      ) : (
                                        <div className={styles.heartedAvatar} style={{ backgroundColor: getAvatarColor(uploaderUsername), width: '16px', height: '16px', fontSize: '0.45rem' }}>
                                          {getInitials(uploaderUsername)}
                                        </div>
                                      )}
                                      <Heart size={8} className={styles.heartMini} />
                                    </div>
                                  )}

                                  {/* Görsel Sahibi Kalp Eylemi */}
                                  {isUploader && (
                                    <button 
                                      type="button" 
                                      onClick={() => handleHeartComment(reply.id)}
                                      className={`${styles.actionBtn} ${reply.isHeartedByOwner ? styles.activeHeart : ''}`}
                                      title="Kalple"
                                    >
                                      <Heart size={12} />
                                    </button>
                                  )}

                                  {/* Silme Seçeneği */}
                                  {canDeleteReply && (
                                    <button 
                                      type="button" 
                                      onClick={() => handleDeleteComment(reply.id)}
                                      className={`${styles.actionBtn} ${styles.deleteBtn}`}
                                      title="Yanıtı Sil"
                                      style={{ marginLeft: 'auto' }}
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* YENİ ANA YORUM EKLEME ALANI */}
      {session ? (
        <form onSubmit={handleAddMainCommentSubmit} className={styles.commentForm}>
          {renderMentionDropdown('main')}
          {userAvatars[session.username] ? (
            <img 
              src={userAvatars[session.username]} 
              alt={session.username} 
              className={styles.avatar} 
              style={{ objectFit: 'cover' }}
            />
          ) : (
            <div 
              className={styles.avatar} 
              style={{ backgroundColor: getAvatarColor(session.username) }}
            >
              {getInitials(session.username)}
            </div>
          )}
          <textarea
            ref={mainInputRef}
            className={styles.textarea}
            placeholder="Yorum ekleyin..."
            value={mainCommentText}
            onChange={(e) => {
              setMainCommentText(e.target.value);
              checkMention(e.target.value, e.target.selectionStart || 0, 'main');
            }}
            onKeyDown={handleKeyDown}
            onClick={(e) => {
              const target = e.target as HTMLTextAreaElement;
              checkMention(target.value, target.selectionStart || 0, 'main');
            }}
            onKeyUp={(e) => {
              const target = e.target as HTMLTextAreaElement;
              checkMention(target.value, target.selectionStart || 0, 'main');
            }}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
            rows={1}
            maxLength={350}
          />
          <button 
            type="submit" 
            disabled={!mainCommentText.trim() || isPending}
            className={styles.submitBtnText}
          >
            Paylaş
          </button>
        </form>
      ) : (
        <div className={styles.loginPrompt}>
          Yorum yapabilmek ve topluluğa katılmak için lütfen <Link href="/login" style={{ color: 'var(--color-latte)', fontWeight: 700 }}>Giriş Yapın</Link>.
        </div>
      )}
    </div>
  );
}
