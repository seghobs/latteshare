'use client';

import React, { useState, useEffect, useRef, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Send, Search, User, MessageCircle, ArrowLeft, ExternalLink, Heart, X, Image, Trash2, SquarePen, Info, Smile, Reply } from 'lucide-react';
import { 
  sendDirectMessageAction, 
  getDirectMessagesAction, 
  getUsersForMentionAction,
  toggleLikeAction,
  sharePostToUsersAction,
  sendDirectMessageWithImageAction,
  deleteDirectMessageAction,
  toggleMessageReactionAction,
  toggleBlockUserAction
} from '@/lib/actions';
import { formatText } from '@/lib/textHelper';
import styles from './messages.module.css';

interface UserContact {
  id: string;
  username: string;
  fullName: string;
  avatarUrl: string;
}

interface ChatConversation {
  id: string;
  username: string;
  fullName: string;
  avatarUrl: string;
  lastMessage: string;
  timestamp: string;
}

interface DirectMessagesClientProps {
  session: {
    id: string;
    username: string;
    role: string;
  };
  currentUserAvatarUrl: string;
  initialConversations: ChatConversation[];
  contacts: UserContact[];
  initialChatPartner?: string;
  likedImageIds: string[];
  initialBlockedUserIds: string[];
}

export default function DirectMessagesClient({
  session,
  currentUserAvatarUrl,
  initialConversations,
  contacts,
  initialChatPartner,
  likedImageIds,
  initialBlockedUserIds
}: DirectMessagesClientProps) {
  const [selectedPartner, setSelectedPartner] = useState<string | null>(initialChatPartner || null);
  const [messages, setMessages] = useState<any[]>([]);
  const [conversations, setConversations] = useState<ChatConversation[]>(initialConversations);
  const router = useRouter();

  // Rich DM Extension States
  const [replyingToMessage, setReplyingToMessage] = useState<any | null>(null);
  const [activeReactionMenuMessageId, setActiveReactionMenuMessageId] = useState<string | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [blockedUserIds, setBlockedUserIds] = useState<string[]>(initialBlockedUserIds || []);
  const [newChatModalOpen, setNewChatModalOpen] = useState(false);

  // Shared Post Like & Forward States
  const [likedPosts, setLikedPosts] = useState<string[]>(likedImageIds || []);
  const [forwardModalOpen, setForwardModalOpen] = useState(false);
  const [forwardPost, setForwardPost] = useState<any | null>(null);
  const [selectedForwardUsers, setSelectedForwardUsers] = useState<string[]>([]);

  const handleLikeSharedPost = async (postId: string) => {
    const isLiked = likedPosts.includes(postId);
    const nextLikedPosts = isLiked 
      ? likedPosts.filter(id => id !== postId)
      : [...likedPosts, postId];
    
    setLikedPosts(nextLikedPosts);

    startTransition(async () => {
      const res = await toggleLikeAction(postId);
      if (!res.success) {
        setLikedPosts(isLiked ? [...nextLikedPosts, postId] : likedPosts.filter(id => id !== postId));
        alert(res.error || 'Beğeni işlemi gerçekleştirilemedi.');
      } else {
        router.refresh();
      }
    });
  };

  const handleOpenForwardModal = (post: any) => {
    setForwardPost(post);
    setSelectedForwardUsers([]);
    setForwardModalOpen(true);
  };

  const handleForwardPost = async () => {
    if (!forwardPost || selectedForwardUsers.length === 0 || isPending) return;

    startTransition(async () => {
      const res = await sharePostToUsersAction(forwardPost.id, selectedForwardUsers);
      if (res.success) {
        setForwardModalOpen(false);
        setForwardPost(null);
        setSelectedForwardUsers([]);
        router.refresh();
      } else {
        alert(res.error || 'Gönderi paylaşılamadı.');
      }
    });
  };

  const imageInputRef = useRef<HTMLInputElement>(null);

  const handleSendImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedPartner || isPending) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    if (!allowedTypes.includes(file.type)) {
      alert('Fotoğraf sadece JPEG veya PNG formatında olmalıdır.');
      return;
    }

    const maxBytes = 2 * 1024 * 1024;
    if (file.size > maxBytes) {
      alert('Fotoğraf boyutu en fazla 2 MB olabilir.');
      return;
    }

    e.target.value = '';

    const replyToId = replyingToMessage?.id || '';
    const replyToSender = replyingToMessage?.senderUsername || '';
    const replyToText = replyingToMessage ? (replyingToMessage.imageUrl ? '[Fotoğraf]' : replyingToMessage.content) : '';

    setReplyingToMessage(null);

    const formData = new FormData();
    formData.append('receiverUsername', selectedPartner);
    formData.append('imageFile', file);
    if (replyToId) {
      formData.append('replyToMessageId', replyToId);
      formData.append('replyToMessageSender', replyToSender);
      formData.append('replyToMessageText', replyToText);
    }

    const optimisticId = 'opt_img_' + Math.random().toString(36).substring(2, 9);
    const optimisticMsg = {
      id: optimisticId,
      senderId: session.id,
      senderUsername: session.username,
      receiverId: '',
      receiverUsername: selectedPartner,
      content: '[Fotoğraf]',
      imageUrl: URL.createObjectURL(file),
      replyToMessageId: replyToId || undefined,
      replyToMessageSender: replyToSender || undefined,
      replyToMessageText: replyToText || undefined,
      createdAt: new Date().toISOString()
    };

    setMessages(prev => [...prev, optimisticMsg]);

    startTransition(async () => {
      const res = await sendDirectMessageWithImageAction(formData);
      if (res.success && res.message) {
        setMessages(prev => prev.map(m => m.id === optimisticId ? res.message : m));
        updateConversationsList(selectedPartner, '[Fotoğraf]');
      } else {
        setMessages(prev => prev.filter(m => m.id !== optimisticId));
        alert(res.error || 'Resim gönderilemedi.');
      }
    });
  };

  const handleMessageReaction = async (messageId: string, reactionEmoji: string = '❤️') => {
    setMessages(prev => prev.map(msg => {
      if (msg.id === messageId) {
        return {
          ...msg,
          reaction: msg.reaction === reactionEmoji ? undefined : reactionEmoji
        };
      }
      return msg;
    }));

    startTransition(async () => {
      const res = await toggleMessageReactionAction(messageId, reactionEmoji);
      if (!res.success) {
        alert(res.error || 'Reaksiyon güncellenemedi.');
        const fetchRes = await getDirectMessagesAction(selectedPartner!);
        if (fetchRes.success && fetchRes.messages) {
          setMessages(fetchRes.messages);
        }
      }
    });
  };

  const handleUnsendMessage = async (messageId: string) => {
    if (!confirm('Bu mesajı geri almak (silmek) istediğinize emin misiniz?')) return;

    setMessages(prev => prev.filter(m => m.id !== messageId));

    startTransition(async () => {
      const res = await deleteDirectMessageAction(messageId);
      if (!res.success) {
        alert(res.error || 'Mesaj silinemedi.');
        const fetchRes = await getDirectMessagesAction(selectedPartner!);
        if (fetchRes.success && fetchRes.messages) {
          setMessages(fetchRes.messages);
        }
      } else {
        router.refresh();
      }
    });
  };

  const handleBlockToggle = async () => {
    if (!activePartnerUser) return;
    startTransition(async () => {
      const res = await toggleBlockUserAction(activePartnerUser.username);
      if (res.success) {
        if (res.blocked) {
          setBlockedUserIds(prev => [...prev, activePartnerUser.id]);
        } else {
          setBlockedUserIds(prev => prev.filter(id => id !== activePartnerUser.id));
        }
      } else {
        alert(res.error || 'İşlem başarısız.');
      }
    });
  };

  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isPending, startTransition] = useTransition();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // --- MENTION AUTOCOMPLETE STATE ---
  const [mentionSuggestions, setMentionSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestionStartIndex, setSuggestionStartIndex] = useState(0);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(0);
  const chatInputRef = useRef<HTMLInputElement>(null);

  const checkMention = (text: string, cursorPosition: number) => {
    const textBeforeCursor = text.slice(0, cursorPosition);
    const match = textBeforeCursor.match(/@([a-zA-Z0-9_ğüşıöçĞÜŞİÖÇ]*)$/);
    
    if (match) {
      const query = match[1].toLowerCase();
      const startIndex = cursorPosition - match[0].length;
      
      const filtered = contacts.filter(u => 
        u.username.toLowerCase().includes(query) || 
        (u.fullName && u.fullName.toLowerCase().includes(query))
      );
      
      setMentionSuggestions(filtered);
      setSuggestionStartIndex(startIndex);
      setShowSuggestions(filtered.length > 0);
      setActiveSuggestionIndex(0);
    } else {
      setShowSuggestions(false);
    }
  };

  const selectUser = (username: string) => {
    const text = inputText;
    const before = text.slice(0, suggestionStartIndex);
    const after = text.slice(chatInputRef.current?.selectionStart || 0);
    const newText = before + `@${username} ` + after;
    setInputText(newText);
    setShowSuggestions(false);
    
    setTimeout(() => {
      if (chatInputRef.current) {
        chatInputRef.current.focus();
        const newPos = before.length + username.length + 2;
        chatInputRef.current.setSelectionRange(newPos, newPos);
      }
    }, 50);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (showSuggestions) {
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
        return;
      }
    }
  };

  const renderMentionDropdown = () => {
    if (!showSuggestions || mentionSuggestions.length === 0) {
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

  // Avatar helper methods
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

  // 1. Polling: Mesajları periyodik olarak güncelle (3 saniyede bir)
  useEffect(() => {
    if (!selectedPartner) {
      setMessages([]);
      return;
    }

    const fetchMessages = async () => {
      const res = await getDirectMessagesAction(selectedPartner);
      if (res.success && res.messages) {
        setMessages(res.messages);
      }
    };

    fetchMessages(); // Sayfa yüklendiğinde hemen çek

    const interval = setInterval(fetchMessages, 3000);
    return () => clearInterval(interval);
  }, [selectedPartner]);

  // 2. Mesaj akışını yeni mesaj geldiğinde veya sohbet değiştiğinde en alta kaydır
  const prevMessagesLengthRef = useRef(0);
  const prevPartnerRef = useRef<string | null>(null);

  useEffect(() => {
    if (!selectedPartner) {
      prevMessagesLengthRef.current = 0;
      prevPartnerRef.current = null;
      return;
    }

    const partnerChanged = prevPartnerRef.current !== selectedPartner;
    const newMessagesArrived = messages.length > prevMessagesLengthRef.current;

    if (partnerChanged || newMessagesArrived) {
      messagesEndRef.current?.scrollIntoView({ 
        behavior: partnerChanged ? 'instant' : 'smooth' 
      } as ScrollIntoViewOptions);
      prevPartnerRef.current = selectedPartner;
      prevMessagesLengthRef.current = messages.length;
    }
  }, [messages, selectedPartner]);

  // 3. Mesaj Gönderme İşlemi
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !selectedPartner || isPending) return;

    const text = inputText.trim();
    setInputText('');

    const replyToId = replyingToMessage?.id || undefined;
    const replyToSender = replyingToMessage?.senderUsername || undefined;
    const replyToText = replyingToMessage ? (replyingToMessage.imageUrl ? '[Fotoğraf]' : replyingToMessage.content) : undefined;

    setReplyingToMessage(null);

    // Optimistik yerel ekleme (Arayüzde anında hissetmek için)
    const optimisticMessage = {
      id: 'opt_' + Math.random().toString(36).substring(2, 9),
      senderId: session.id,
      senderUsername: session.username,
      receiverId: '', // Opsiyonel
      receiverUsername: selectedPartner,
      content: text,
      replyToMessageId: replyToId,
      replyToMessageSender: replyToSender,
      replyToMessageText: replyToText,
      createdAt: new Date().toISOString()
    };
    setMessages(prev => [...prev, optimisticMessage]);

    startTransition(async () => {
      const res = await sendDirectMessageAction(selectedPartner, text, replyToId, replyToSender, replyToText);
      if (res.success && res.message) {
        // Sunucudan gelen kesin mesajla optimistik olanı eşle
        setMessages(prev => prev.map(m => m.id === optimisticMessage.id ? res.message : m));
        
        // Kenar barındaki son mesaj özetini güncelle
        updateConversationsList(selectedPartner, text);
      } else {
        // Hata durumunda optimistik mesajı kaldır
        setMessages(prev => prev.filter(m => m.id !== optimisticMessage.id));
        alert(res.error || 'Mesaj gönderilemedi.');
      }
    });
  };

  const updateConversationsList = (partnerUsername: string, lastText: string) => {
    setConversations(prev => {
      const partnerContact = contacts.find(c => c.username === partnerUsername);
      const existingIndex = prev.findIndex(c => c.username === partnerUsername);

      const updatedConv = {
        id: partnerContact?.id || 'temp',
        username: partnerUsername,
        fullName: partnerContact?.fullName || '',
        avatarUrl: partnerContact?.avatarUrl || '',
        lastMessage: lastText,
        timestamp: new Date().toISOString()
      };

      let newConversations = [...prev];
      if (existingIndex !== -1) {
        newConversations.splice(existingIndex, 1);
      }
      newConversations.unshift(updatedConv); // En üste ekle
      return newConversations;
    });
  };

  // Son mesaj metnini formatla (Örnek: paylaşılan gönderi durumunda temiz bir başlık göster)
  const formatLastMessage = (content: string) => {
    if (content.startsWith('__SHARED_POST__:')) {
      try {
        const jsonStr = content.substring('__SHARED_POST__:'.length);
        const post = JSON.parse(jsonStr);
        return `Gönderi: ${post.title}`;
      } catch {
        return 'Gönderi';
      }
    }
    return content;
  };

  // En son iletişime geçilenler en üstte olacak şekilde tüm kişileri sırala/birleştir
  const getSortedForwardContacts = () => {
    const sortedList: any[] = [];
    const addedUsernames = new Set<string>();

    // 1. En son iletişime geçilenler (konuşmalar listesi)
    conversations.forEach(c => {
      if (!addedUsernames.has(c.username)) {
        const contactDetail = contacts.find(usr => usr.username === c.username);
        sortedList.push({
          id: contactDetail?.id || c.id,
          username: c.username,
          fullName: c.fullName || contactDetail?.fullName || '',
          avatarUrl: c.avatarUrl || contactDetail?.avatarUrl || ''
        });
        addedUsernames.add(c.username);
      }
    });

    // 2. Diğer kişiler
    contacts.forEach(c => {
      if (!addedUsernames.has(c.username)) {
        sortedList.push(c);
        addedUsernames.add(c.username);
      }
    });

    return sortedList;
  };

  // Yeni sohbet başlatma
  const handleStartChat = (username: string) => {
    setSelectedPartner(username);
    setSearchQuery(''); // Arama kutusunu temizle
  };

  // Arama filtresine uyan kişileri getir
  const filteredContacts = searchQuery.trim() === ''
    ? []
    : contacts.filter(c => 
        c.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.fullName.toLowerCase().includes(searchQuery.toLowerCase())
      );

  // Aktif konuşmadaki partner bilgisini çek
  const activePartnerUser = contacts.find(c => c.username === selectedPartner) || 
    conversations.find(c => c.username === selectedPartner);

  return (
    <div className={`${styles.messagesContainer} glass-panel animate-fade-in`}>
      
      {/* SOL PANEL: SOHBET GEÇMİŞİ & KULLANICI ARAMA */}
      <aside className={styles.sidebar}>
        <div className={styles.sidebarHeader} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 className="font-serif" style={{ fontSize: '1.25rem', margin: 0 }}>Mesaj Kutusu</h2>
          <button 
            type="button" 
            className={styles.newChatBtn}
            onClick={() => setNewChatModalOpen(true)}
            title="Yeni Mesaj Gönder"
          >
            <SquarePen size={20} />
          </button>
        </div>

        {/* Kullanıcı Arama / Yeni Sohbet */}
        <div className={styles.searchBox}>
          <div className={styles.searchInputWrapper}>
            <Search size={16} className={styles.searchIcon} />
            <input 
              type="text" 
              placeholder="Yeni sohbet başlat..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={styles.searchInput}
            />
          </div>

          {/* Arama Sonuçları Açılır Paneli */}
          {searchQuery.trim() !== '' && (
            <div className={styles.searchResults}>
              {filteredContacts.length === 0 ? (
                <p className={styles.noResults}>Kullanıcı bulunamadı.</p>
              ) : (
                filteredContacts.map(user => (
                  <button 
                    key={user.id} 
                    onClick={() => handleStartChat(user.username)}
                    className={styles.resultItem}
                  >
                    {user.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={user.avatarUrl} alt={user.username} className={styles.avatarImg} />
                    ) : (
                      <div className={styles.avatarColor} style={{ backgroundColor: getAvatarColor(user.username) }}>
                        {getInitials(user.username)}
                      </div>
                    )}
                    <div className={styles.resultInfo}>
                      <span className={styles.resultUsername}>@{user.username}</span>
                      <span className={styles.resultFullName}>{user.fullName}</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Konuşmalar Listesi */}
        <div className={styles.conversationsList}>
          {conversations.length === 0 ? (
            <div className={styles.emptyConversations}>
              <MessageCircle size={32} style={{ color: 'var(--color-cream)', marginBottom: '8px' }} />
              <p style={{ fontSize: '0.85rem', color: 'var(--color-muted)' }}>
                Henüz sohbet geçmişiniz bulunmuyor. Arama kutusundan sohbet başlatın.
              </p>
            </div>
          ) : (
            conversations.map(conv => {
              const isSelected = selectedPartner === conv.username;
              const dateStr = new Date(conv.timestamp).toLocaleTimeString('tr-TR', {
                hour: '2-digit',
                minute: '2-digit'
              });

              return (
                <button 
                  key={conv.username}
                  onClick={() => setSelectedPartner(conv.username)}
                  className={`${styles.conversationItem} ${isSelected ? styles.selectedConv : ''}`}
                >
                  <div className={styles.avatarWrapper}>
                    {conv.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={conv.avatarUrl} alt={conv.username} className={styles.avatarImg} />
                    ) : (
                      <div className={styles.avatarColor} style={{ backgroundColor: getAvatarColor(conv.username) }}>
                        {getInitials(conv.username)}
                      </div>
                    )}
                    <span className={styles.activeDot} />
                  </div>
                  <div className={styles.convDetails}>
                    <div className={styles.convHeader}>
                      <span className={styles.convName}>@{conv.username}</span>
                      <span className={styles.convTime}>{dateStr}</span>
                    </div>
                    <p className={styles.convLastMessage}>{formatLastMessage(conv.lastMessage)}</p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* SAĞ PANEL: SOHBET EKRANI */}
      <main className={styles.chatArea}>
        {selectedPartner ? (
          <>
            {/* Sohbet Üst Başlık (Header) */}
            <div className={styles.chatHeader}>
              <button 
                onClick={() => setSelectedPartner(null)} 
                className={styles.backBtn}
              >
                <ArrowLeft size={20} />
              </button>

              <Link 
                href={`/profile/${selectedPartner}`} 
                className={styles.chatHeaderProfileLink}
                title="Profilini Gör"
                style={{ display: 'flex', alignItems: 'center', gap: '12px', textDecoration: 'none', color: 'inherit' }}
              >
                <div className={styles.chatHeaderAvatarWrapper}>
                  {activePartnerUser?.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={activePartnerUser.avatarUrl} alt={selectedPartner} className={styles.chatHeaderAvatar} />
                  ) : (
                    <div 
                      className={styles.chatHeaderAvatarColor} 
                      style={{ backgroundColor: getAvatarColor(selectedPartner) }}
                    >
                      {getInitials(selectedPartner)}
                    </div>
                  )}
                  <span className={styles.activeDotHeader} />
                </div>

                <div className={styles.chatHeaderMeta}>
                  <span className={styles.chatHeaderUsername}>@{selectedPartner}</span>
                  <span className={styles.chatHeaderFullName}>
                    {activePartnerUser?.fullName || 'Kahve Sever'}
                  </span>
                </div>
              </Link>

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginLeft: 'auto' }}>
                <button 
                  type="button" 
                  className={`${styles.detailsToggleBtn} ${showDetails ? styles.detailsToggleBtnActive : ''}`}
                  onClick={() => setShowDetails(prev => !prev)}
                  title="Sohbet Detayları"
                >
                  <Info size={20} />
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flex: 1, overflow: 'hidden', width: '100%', minHeight: 0 }}>
              {/* Sol Taraf: Mesaj Balonları ve Giriş Alanı */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', minWidth: 0, minHeight: 0, overflow: 'hidden' }}>
                {/* Mesajlar Balon Akışı */}
                <div className={styles.messagesFlow}>
                  {messages.length === 0 ? (
                    <div className={styles.emptyChatPrompt}>
                      <p>Sohbetin başlangıcı. Sıcacık bir selam verin! ☕</p>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isMe = msg.senderId === session.id;
                      const time = new Date(msg.createdAt).toLocaleTimeString('tr-TR', {
                        hour: '2-digit',
                        minute: '2-digit'
                      });

                      const isSharedPost = msg.content.startsWith('__SHARED_POST__:');

                      const renderMessageContent = (content: string) => {
                        if (content.startsWith('__SHARED_POST__:')) {
                          try {
                            const jsonStr = content.substring('__SHARED_POST__:'.length);
                            const post = JSON.parse(jsonStr);
                            return (
                              <Link href={`/image/${post.id}`} className={styles.sharedPostCard}>
                                <div className={styles.sharedPostCardHeader}>
                                  {(() => {
                                    const postUploaderContact = contacts.find(c => c.username === post.uploadedByUsername);
                                    return postUploaderContact?.avatarUrl ? (
                                      <img 
                                        src={postUploaderContact.avatarUrl} 
                                        alt={post.uploadedByUsername} 
                                        className={styles.sharedPostCardAvatarImg} 
                                      />
                                    ) : (
                                      <div 
                                        className={styles.sharedPostCardAvatar} 
                                        style={{ backgroundColor: getAvatarColor(post.uploadedByUsername) }}
                                      >
                                        {getInitials(post.uploadedByUsername)}
                                      </div>
                                    );
                                  })()}
                                  <span className={styles.sharedPostCardUsername}>@{post.uploadedByUsername}</span>
                                </div>
                                <div className={styles.sharedPostImageWrapper}>
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={post.url} alt={post.title} className={styles.sharedPostImage} />
                                </div>
                                <div className={styles.sharedPostMeta}>
                                  <span className={styles.sharedPostTitle}>{post.title}</span>
                                </div>
                              </Link>
                            );
                          } catch (err) {
                            console.error('Failed to parse shared post JSON:', err);
                            return <p className={styles.messageContent}>{formatText(content)}</p>;
                          }
                        }
                        return <p className={styles.messageContent}>{formatText(content)}</p>;
                      };

                      return (
                        <div 
                          key={msg.id} 
                          className={`${styles.messageWrapper} ${isMe ? styles.sentWrapper : styles.receivedWrapper}`}
                        >
                          {/* Received message partner avatar */}
                          {!isMe && (
                            <Link href={`/profile/${selectedPartner}`} className={styles.bubbleAvatarWrapper} style={{ zIndex: 3 }}>
                              {activePartnerUser?.avatarUrl ? (
                                <img src={activePartnerUser.avatarUrl} alt={selectedPartner || ''} className={styles.bubbleAvatar} />
                              ) : (
                                <div 
                                  className={styles.bubbleAvatarColor} 
                                  style={{ backgroundColor: getAvatarColor(selectedPartner || '') }}
                                >
                                  {getInitials(selectedPartner || '')}
                                </div>
                              )}
                            </Link>
                          )}

                          {isSharedPost ? (
                            (() => {
                              let postObj = null;
                              try {
                                const jsonStr = msg.content.substring('__SHARED_POST__:'.length);
                                postObj = JSON.parse(jsonStr);
                              } catch {}

                              return (
                                <div className={styles.sharedPostWrapper}>
                                  <div className={styles.sharedPostBubble}>
                                    {renderMessageContent(msg.content)}
                                    <span className={styles.sharedPostTime}>{time}</span>
                                  </div>
                                  {postObj && (
                                    <div className={styles.sharedPostActions}>
                                      <button
                                        type="button"
                                        className={styles.postActionBtn}
                                        onClick={() => handleLikeSharedPost(postObj.id)}
                                        title="Gönderiyi Beğen"
                                      >
                                        <Heart 
                                          size={15} 
                                          fill={likedPosts.includes(postObj.id) ? '#e0245e' : 'none'} 
                                          color={likedPosts.includes(postObj.id) ? '#e0245e' : 'var(--color-muted)'} 
                                        />
                                      </button>
                                      <button
                                        type="button"
                                        className={styles.postActionBtn}
                                        onClick={() => handleOpenForwardModal(postObj)}
                                        title="Gönderiyi Paylaş (İleri Gönder)"
                                      >
                                        <Send size={15} color="var(--color-muted)" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              );
                            })()
                          ) : (
                            <div 
                              className={`${styles.messageBubbleContainer} ${isMe ? styles.sentBubbleContainer : styles.receivedBubbleContainer}`}
                              onDoubleClick={() => handleMessageReaction(msg.id)}
                            >
                              {/* Sent messages actions (hover triggered) */}
                              {isMe && (
                                <div className={styles.sentActionGroup}>
                                  <button 
                                    type="button" 
                                    className={styles.unsendBtn}
                                    onClick={() => handleUnsendMessage(msg.id)}
                                    title="Mesajı Geri Al (Sil)"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    className={styles.reactionOverlayBtn}
                                    onClick={() => setActiveReactionMenuMessageId(prev => prev === msg.id ? null : msg.id)}
                                    title="İfade Bırak"
                                  >
                                    <Smile size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    className={styles.replyOverlayBtn}
                                    onClick={() => setReplyingToMessage(msg)}
                                    title="Yanıtla"
                                  >
                                    <Reply size={14} />
                                  </button>
                                </div>
                              )}

                              {/* Message bubble */}
                              <div className={`${styles.messageBubble} ${isMe ? styles.sentBubble : styles.receivedBubble} ${msg.imageUrl ? styles.imageBubble : ''}`}>
                                {/* Quote reply rendering */}
                                {msg.replyToMessageText && (
                                  <div className={styles.quotedMessage}>
                                    <span className={styles.quotedSender}>@{msg.replyToMessageSender}</span>
                                    <span className={styles.quotedText}>{msg.replyToMessageText}</span>
                                  </div>
                                )}

                                {msg.imageUrl ? (
                                  <div className={styles.imageMessageWrapper}>
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img 
                                      src={msg.imageUrl} 
                                      alt="Gönderilen Resim" 
                                      className={styles.imageMessage} 
                                      onClick={() => window.open(msg.imageUrl, '_blank')}
                                      title="Tam boyutta aç"
                                    />
                                  </div>
                                ) : (
                                  renderMessageContent(msg.content)
                                )}
                                <span className={styles.messageTime}>{time}</span>
                                {msg.reaction && (
                                  <span className={styles.reactionBadge} title="Reaksiyon">{msg.reaction}</span>
                                )}
                              </div>

                              {/* Received messages actions (hover triggered) */}
                              {!isMe && (
                                <div className={styles.receivedActionGroup}>
                                  <button
                                    type="button"
                                    className={styles.reactionOverlayBtn}
                                    onClick={() => setActiveReactionMenuMessageId(prev => prev === msg.id ? null : msg.id)}
                                    title="İfade Bırak"
                                  >
                                    <Smile size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    className={styles.replyOverlayBtn}
                                    onClick={() => setReplyingToMessage(msg)}
                                    title="Yanıtla"
                                  >
                                    <Reply size={14} />
                                  </button>
                                </div>
                              )}

                              {/* Floating Reaction Bar Menu Picker */}
                              {activeReactionMenuMessageId === msg.id && (
                                <div className={styles.emojiPickerBar}>
                                  {['❤️', '👍', '😂', '😮', '😢', '🙏'].map(emoji => (
                                    <button
                                      key={emoji}
                                      type="button"
                                      className={styles.emojiReactionBtn}
                                      onClick={() => {
                                        handleMessageReaction(msg.id, emoji);
                                        setActiveReactionMenuMessageId(null);
                                      }}
                                    >
                                      {emoji}
                                    </button>
                                  ))}
                                  <button
                                    type="button"
                                    className={styles.emojiCloseBtn}
                                    onClick={() => setActiveReactionMenuMessageId(null)}
                                  >
                                    <X size={10} />
                                  </button>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Sent message (my own) avatar on the right */}
                          {isMe && (
                            <Link href={`/profile/${session.username}`} className={styles.bubbleAvatarWrapperSent} style={{ zIndex: 3 }}>
                              {currentUserAvatarUrl ? (
                                <img src={currentUserAvatarUrl} alt={session.username} className={styles.bubbleAvatar} />
                              ) : (
                                <div 
                                  className={styles.bubbleAvatarColor} 
                                  style={{ backgroundColor: getAvatarColor(session.username) }}
                                >
                                  {getInitials(session.username)}
                                </div>
                              )}
                            </Link>
                          )}
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Reply Quoted Preview Bar */}
                {replyingToMessage && (
                  <div className={styles.replyPreviewBar}>
                    <div className={styles.replyPreviewContent}>
                      <span className={styles.replyPreviewSender}>@{replyingToMessage.senderUsername} kullanıcısına yanıt veriliyor:</span>
                      <p className={styles.replyPreviewText}>
                        {replyingToMessage.imageUrl ? '[Fotoğraf]' : replyingToMessage.content}
                      </p>
                    </div>
                    <button 
                      type="button" 
                      onClick={() => setReplyingToMessage(null)}
                      className={styles.closeReplyBtn}
                    >
                      <X size={16} />
                    </button>
                  </div>
                )}

                {/* Mesaj Yazma / Gönderme Alanı */}
                <form onSubmit={handleSendMessage} className={styles.chatInputForm}>
                  {renderMentionDropdown()}
                  
                  <button 
                    type="button" 
                    className={styles.attachmentBtn} 
                    onClick={() => imageInputRef.current?.click()}
                    title="Fotoğraf Gönder"
                    disabled={isPending}
                  >
                    <Image size={20} />
                  </button>
                  
                  <input 
                    type="file" 
                    ref={imageInputRef} 
                    accept="image/jpeg,image/png,image/jpg" 
                    style={{ display: 'none' }} 
                    onChange={handleSendImage} 
                  />
                  
                  <input 
                    ref={chatInputRef}
                    type="text" 
                    placeholder="Mesaj yazın..."
                    value={inputText}
                    onChange={(e) => {
                      setInputText(e.target.value);
                      checkMention(e.target.value, e.target.selectionStart || 0);
                    }}
                    onKeyDown={handleInputKeyDown}
                    onClick={(e) => {
                      const target = e.target as HTMLInputElement;
                      checkMention(target.value, target.selectionStart || 0);
                    }}
                    onKeyUp={(e) => {
                      const target = e.target as HTMLInputElement;
                      checkMention(target.value, target.selectionStart || 0);
                    }}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                    maxLength={400}
                    className={styles.chatInput}
                  />
                  <button 
                    type="submit" 
                    disabled={!inputText.trim() || isPending}
                    className={styles.sendBtn}
                  >
                    <Send size={18} />
                  </button>
                </form>
              </div>

              {/* Sağ Panel: Sohbet Detayları */}
              {showDetails && (
                <aside className={styles.detailsPanel}>
                  <div className={styles.detailsHeader}>
                    <h3 className="font-serif" style={{ fontSize: '1.1rem', margin: 0 }}>Detaylar</h3>
                  </div>

                  <div className={styles.detailsProfile}>
                    {activePartnerUser?.avatarUrl ? (
                      <img src={activePartnerUser.avatarUrl} alt={selectedPartner} className={styles.detailsAvatarImg} />
                    ) : (
                      <div 
                        className={styles.detailsAvatarColor} 
                        style={{ backgroundColor: getAvatarColor(selectedPartner) }}
                      >
                        {getInitials(selectedPartner)}
                      </div>
                    )}
                    <h4 className={styles.detailsUsername}>@{selectedPartner}</h4>
                    <span className={styles.detailsFullName}>{activePartnerUser?.fullName || 'Kahve Sever'}</span>
                    
                    <Link 
                      href={`/profile/${selectedPartner}`} 
                      className="btn btn-secondary"
                      style={{ fontSize: '0.8rem', padding: '6px 12px', marginTop: '10px' }}
                    >
                      Profili Gör
                    </Link>
                  </div>

                  <div className={styles.detailsSection}>
                    <button
                      type="button"
                      onClick={handleBlockToggle}
                      className={blockedUserIds.includes(activePartnerUser?.id || '') ? styles.unblockBtn : styles.blockBtn}
                    >
                      {blockedUserIds.includes(activePartnerUser?.id || '') ? 'Engeli Kaldır' : 'Engelle'}
                    </button>
                  </div>

                  <div className={styles.detailsSection} style={{ flex: 1, overflowY: 'auto' }}>
                    <h4 className={styles.detailsSectionTitle}>Paylaşılan Medya</h4>
                    {(() => {
                      const sharedMedia = messages.filter(m => m.imageUrl || m.content.startsWith('__SHARED_POST__:'));
                      if (sharedMedia.length === 0) {
                        return <p className={styles.noMediaText}>Fotoğraf veya gönderi yok.</p>;
                      }
                      return (
                        <div className={styles.galleryGrid}>
                          {sharedMedia.map((m) => {
                            let imgUrl = '';
                            let linkUrl = '';
                            if (m.imageUrl) {
                              imgUrl = m.imageUrl;
                              linkUrl = m.imageUrl;
                            } else {
                              try {
                                const jsonStr = m.content.substring('__SHARED_POST__:'.length);
                                const post = JSON.parse(jsonStr);
                                imgUrl = post.url;
                                linkUrl = `/image/${post.id}`;
                              } catch {}
                            }

                            if (!imgUrl) return null;

                            return (
                              <Link 
                                key={m.id} 
                                href={linkUrl} 
                                target={m.imageUrl ? '_blank' : '_self'}
                                className={styles.galleryItem}
                              >
                                <img src={imgUrl} alt="Paylaşılan Görsel" className={styles.galleryImg} />
                              </Link>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                </aside>
              )}
            </div>
          </>
        ) : (
          <div className={styles.noChatSelected}>
            <MessageCircle size={48} style={{ color: 'var(--color-cream)', marginBottom: '16px' }} />
            <h3 className="font-serif" style={{ fontSize: '1.25rem', marginBottom: '8px' }}>Mesajlarınız</h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--color-muted)', maxWidth: '280px', margin: '0 auto 20px auto' }}>
              Bir arkadaşınıza özel mesajlar veya gönderiler göndermek için sohbet başlatın.
            </p>
            <button 
              type="button" 
              className="btn btn-primary"
              onClick={() => setNewChatModalOpen(true)}
            >
              Mesaj Gönder
            </button>
          </div>
        )}
      </main>

      {/* İLERİ GÖNDER PAYLAŞ MODALI */}
      <ForwardModal
        isOpen={forwardModalOpen}
        onClose={() => setForwardModalOpen(false)}
        post={forwardPost}
        contacts={getSortedForwardContacts()}
        selectedUsers={selectedForwardUsers}
        onSelectUser={(username) => {
          setSelectedForwardUsers(prev => 
            prev.includes(username)
              ? prev.filter(u => u !== username)
              : [...prev, username]
          );
        }}
        onSend={handleForwardPost}
        isPending={isPending}
        getAvatarColor={getAvatarColor}
        getInitials={getInitials}
      />

      {/* YENİ SOHBET BAŞLATMA MODALI */}
      <NewChatModal
        isOpen={newChatModalOpen}
        onClose={() => setNewChatModalOpen(false)}
        contacts={contacts}
        onStartChat={handleStartChat}
        getAvatarColor={getAvatarColor}
        getInitials={getInitials}
      />

    </div>
  );
}

// İLERİ GÖNDER / SOHBETTE PAYLAŞ MODALI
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
}: {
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
}) {
  const [searchQuery, setSearchQuery] = useState('');

  // Modal kapandığında arama kutusunu sıfırla
  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
    }
  }, [isOpen]);

  if (!isOpen || !post) return null;

  // Arama filtresine göre kişileri filtrele
  const filteredContacts = contacts.filter((user) => 
    user.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (user.fullName && user.fullName.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={`${styles.modalContent} glass-panel`} onClick={(e) => e.stopPropagation()} style={{ maxWidth: '400px', padding: '24px' }}>
        <div className={styles.modalHeader} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px', marginBottom: '12px' }}>
          <h3 className="font-serif" style={{ fontSize: '1.2rem', margin: 0 }}>Gönderiyi Paylaş</h3>
          <button type="button" onClick={onClose} className={styles.closeBtn} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-muted)' }}>
            <X size={20} />
          </button>
        </div>
        
        {/* Gönderi Önizleme */}
        <div className={styles.sharedPostPreviewMini}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={post.url} alt={post.title} className={styles.miniPostImage} />
          <div className={styles.miniPostInfo}>
            <span className={styles.miniPostUploader}>@{post.uploadedByUsername}</span>
            <span className={styles.miniPostTitle}>{post.title}</span>
          </div>
        </div>

        {/* Arama Çubuğu */}
        <div style={{ marginBottom: '14px' }}>
          <div className={styles.searchInputWrapper} style={{ padding: '8px 14px', borderRadius: '20px' }}>
            <Search size={14} className={styles.searchIcon} />
            <input 
              type="text" 
              placeholder="Alıcı ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={styles.searchInput}
              style={{ fontSize: '0.82rem' }}
            />
          </div>
        </div>

        {/* Kişi Listesi */}
        <div className={styles.userListScroll} style={{ maxHeight: '240px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {filteredContacts.length === 0 ? (
            <p style={{ textAlign: 'center', color: 'var(--color-muted)', padding: '24px 0', fontSize: '0.9rem' }}>
              Sonuç bulunamadı.
            </p>
          ) : (
            filteredContacts.map((user) => {
              const isSelected = selectedUsers.includes(user.username);
              return (
                <div key={user.id} className={styles.modalUserRow} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0' }}>
                  <div className={styles.modalUserLink} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {user.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={user.avatarUrl} alt={user.username} className={styles.tinyAvatarImg} style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }} />
                    ) : (
                      <div 
                        className={styles.tinyAvatarColor} 
                        style={{ backgroundColor: getAvatarColor(user.username), width: '32px', height: '32px', borderRadius: '50%', color: '#fff', fontSize: '0.75rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', textTransform: 'uppercase' }}
                      >
                        {getInitials(user.username)}
                      </div>
                    )}
                    <div className={styles.modalUserMeta} style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                      <span className={styles.modalUserUsername} style={{ fontSize: '0.85rem', fontWeight: 700 }}>@{user.username}</span>
                      <span className={styles.modalUserFullName} style={{ fontSize: '0.72rem', color: 'var(--color-muted)' }}>{user.fullName || 'Kahve Sever'}</span>
                    </div>
                  </div>
                  
                  <button
                    type="button"
                    className={`${styles.forwardSelectBtn} ${isSelected ? styles.forwardSelectBtnActive : ''}`}
                    onClick={() => onSelectUser(user.username)}
                  >
                    {isSelected ? 'Seçildi' : 'Seç'}
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className={styles.modalFooter} style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px', borderTop: '1px solid var(--border-color)', paddingTop: '12px' }}>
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

// YENİ SOHBET BAŞLATMA MODALI
interface NewChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  contacts: UserContact[];
  onStartChat: (username: string) => void;
  getAvatarColor: (name: string) => string;
  getInitials: (name: string) => string;
}

function NewChatModal({
  isOpen,
  onClose,
  contacts,
  onStartChat,
  getAvatarColor,
  getInitials
}: NewChatModalProps) {
  const [searchQuery, setSearchQuery] = useState('');

  // Modal kapandığında arama kutusunu sıfırla
  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Arama filtresine göre kişileri filtrele
  const filteredContacts = searchQuery.trim() === ''
    ? contacts
    : contacts.filter((user) => 
        user.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (user.fullName && user.fullName.toLowerCase().includes(searchQuery.toLowerCase()))
      );

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={`${styles.modalContent} glass-panel`} onClick={(e) => e.stopPropagation()} style={{ maxWidth: '400px', padding: '24px' }}>
        <div className={styles.modalHeader} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px', marginBottom: '12px' }}>
          <h3 className="font-serif" style={{ fontSize: '1.2rem', margin: 0 }}>Yeni Mesaj</h3>
          <button type="button" onClick={onClose} className={styles.closeBtn} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-muted)' }}>
            <X size={20} />
          </button>
        </div>
        
        {/* Arama Çubuğu */}
        <div style={{ marginBottom: '14px' }}>
          <div className={styles.searchInputWrapper} style={{ padding: '8px 14px', borderRadius: '20px' }}>
            <Search size={14} className={styles.searchIcon} />
            <input 
              type="text" 
              placeholder="Ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={styles.searchInput}
              style={{ fontSize: '0.82rem' }}
            />
          </div>
        </div>

        {/* Kişi Listesi */}
        <div className={styles.userListScroll} style={{ maxHeight: '280px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {filteredContacts.length === 0 ? (
            <p style={{ textAlign: 'center', color: 'var(--color-muted)', padding: '24px 0', fontSize: '0.9rem' }}>
              Sonuç bulunamadı.
            </p>
          ) : (
            filteredContacts.map((user) => (
              <button
                key={user.id}
                type="button"
                className={styles.modalUserRow}
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', width: '100%', border: 'none', background: 'none', cursor: 'pointer', borderRadius: 'var(--radius-sm)', transition: 'background-color 0.2s ease' }}
                onClick={() => {
                  onStartChat(user.username);
                  onClose();
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(78, 54, 41, 0.05)'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
              >
                <div className={styles.modalUserLink} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.username} className={styles.tinyAvatarImg} style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }} />
                  ) : (
                    <div 
                      className={styles.tinyAvatarColor} 
                      style={{ backgroundColor: getAvatarColor(user.username), width: '32px', height: '32px', borderRadius: '50%', color: '#fff', fontSize: '0.75rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', textTransform: 'uppercase' }}
                    >
                      {getInitials(user.username)}
                    </div>
                  )}
                  <div className={styles.modalUserMeta} style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                    <span className={styles.modalUserUsername} style={{ fontSize: '0.85rem', fontWeight: 700 }}>@{user.username}</span>
                    <span className={styles.modalUserFullName} style={{ fontSize: '0.72rem', color: 'var(--color-muted)' }}>{user.fullName || 'Kahve Sever'}</span>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
