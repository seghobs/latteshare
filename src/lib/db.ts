import fs from 'fs';
import path from 'path';

// Veritabanı dosya yolu (Next.js dev modunda yeniden yükleme tetiklememesi için kök dizinde saklanır)
const DB_PATH = path.join(process.cwd(), 'db.json');

export interface User {
  id: string;
  username: string;
  passwordHash: string; // Şifre düz metin olarak saklanacak (demo amaçlı, pratiklik için)
  role: 'user' | 'admin';
  createdAt: string;
  fullName?: string;
  bio?: string;
  avatarUrl?: string;
  website?: string; // Web sitesi / Link alanı (Instagram'daki gibi)
  favorites?: string[]; // Favorilenen görsel ID'leri
  following?: string[]; // Takip edilen kullanıcı ID'leri
  followers?: string[]; // Takipçi kullanıcı ID'leri
  blockedUsers?: string[]; // Engellenen kullanıcı ID'leri
}

export interface DirectMessage {
  id: string;
  senderId: string;
  senderUsername: string;
  receiverId: string;
  receiverUsername: string;
  content: string;
  imageUrl?: string;
  reaction?: string;
  replyToMessageId?: string;
  replyToMessageSender?: string;
  replyToMessageText?: string;
  isRead?: boolean;
  createdAt: string;
}

export interface NotificationEntry {
  id: string;
  userId: string;
  senderId: string;
  senderUsername: string;
  type: 'like' | 'comment' | 'follow' | 'message' | 'favorite' | 'mention';
  imageId?: string;
  imageTitle?: string;
  content: string;
  isRead: boolean;
  createdAt: string;
}

export interface ImageComment {
  id: string;
  imageId: string;
  userId: string;
  username: string;
  content: string;
  likes: number;
  likedBy: string[]; // Beğenen kullanıcıların ID listesi
  isPinned?: boolean; // Görsel sahibi tarafından sabitlendi mi
  isHeartedByOwner?: boolean; // Görsel sahibi kalpledi mi
  parentId?: string; // Eğer yanıtsa, ana yorumun ID'si
  replyToUsername?: string; // Hangi kullanıcıya yanıt verildi
  createdAt: string;
}

export interface ImageEntry {
  id: string;
  url: string; // Base64 veri veya yerel dosya yolu (/uploads/...)
  urls?: string[]; // Çoklu görsel albüm yolu
  title: string;
  description: string;
  uploadedBy: string; // User ID
  uploadedByUsername: string;
  status: 'approved' | 'pending';
  views: number;
  likes: number;
  likedBy: string[]; // Kullanıcı ID'leri listesi
  postType?: 'post' | 'reel';
  createdAt: string;
  comments?: ImageComment[]; // YouTube stili yorumlar
  shares?: number;
}

export interface AdDesignConfig {
  bgColor: string;
  textColor: string;
  fontSizeTitle: number;
  fontSizeDesc: number;
  textAlign: 'left' | 'center' | 'right';
  btnBgColor: string;
  btnTextColor: string;
  btnBorderRadius: number;
  padding: number;
  descText: string;
  btnText: string;

  // Yeni Tipografi Alanları
  fontFamily?: string;
  fontWeightTitle?: string;
  fontWeightDesc?: string;
  letterSpacingTitle?: number;
  letterSpacingDesc?: number;
  lineHeightTitle?: number;
  lineHeightDesc?: number;

  // Detaylı Arka Plan Gradiant Alanları
  bgStart?: string;
  bgMiddle?: string;
  bgEnd?: string;
  bgMiddleEnabled?: boolean;
  gradientAngle?: number;

  // Kenarlık Alanları
  borderColor?: string;
  borderWidth?: number;
  borderStyle?: 'solid' | 'dashed' | 'dotted' | 'double' | 'none';
  borderRadius?: number;

  // Gölgelendirme (Shadow) Alanları
  shadowColor?: string;
  shadowBlur?: number;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  shadowSpread?: number;
  textShadowColor?: string;
  textShadowBlur?: number;

  // Rozet (Badge) Alanları
  badgeShow?: boolean;
  badgeText?: string;
  badgeBgColor?: string;
  badgeTextColor?: string;
  badgeFontSize?: number;
  badgeBorderRadius?: number;

  // Hover (Etkileşim) Alanları
  hoverScaleEnabled?: boolean;
  hoverScaleFactor?: number;
  btnHoverBgColor?: string;
  btnHoverTextColor?: string;

  // Ayrı Renkler
  titleColor?: string;
  descColor?: string;

  // Harf Stilleri ve Dönüşümleri
  fontStyleTitle?: 'normal' | 'italic';
  fontStyleDesc?: 'normal' | 'italic';
  textTransformTitle?: 'uppercase' | 'lowercase' | 'capitalize' | 'none';
  textTransformDesc?: 'uppercase' | 'lowercase' | 'capitalize' | 'none';

  // Buton Çerçevesi ve Genişliği
  btnBorderColor?: string;
  btnBorderWidth?: number;
  btnBorderStyle?: 'solid' | 'dashed' | 'dotted' | 'none';
  btnWidthType?: 'auto' | 'full';

  // Resim Arka Planı ve Katman (Overlay)
  bgImageUrl?: string;
  overlayOpacity?: number;
}

export interface AdEntry {
  id: string;
  title: string;
  imageUrl: string; // isDesigned durumunda boş kalabilir
  targetUrl: string;
  location: 'header' | 'sidebar' | 'footer' | 'grid';
  status: 'active' | 'inactive';
  impressions: number;
  clicks: number;
  createdAt: string;
  // Tasarım Modülü Alanları
  isDesigned?: boolean;
  backgroundColor?: string; // 'espresso' | 'mocha' | 'latte' | 'caramel' (hazır şablonlar)
  description?: string;
  buttonText?: string;
  designConfig?: AdDesignConfig; // Canva tarzı zengin tasarım parametreleri
}

export interface SystemSettings {
  siteName: string;
  maxUploadSizeMb: number;
  registrationEnabled: boolean;
}

export interface DatabaseSchema {
  users: User[];
  images: ImageEntry[];
  ads: AdEntry[];
  settings?: SystemSettings;
  messages: DirectMessage[];
  notifications: NotificationEntry[];
}

// Varsayılan / Başlangıç Verileri
const INITIAL_DATABASE: DatabaseSchema = {
  users: [
    {
      id: 'admin-id',
      username: 'admin',
      passwordHash: 'admin123',
      role: 'admin',
      createdAt: new Date().toISOString()
    },
    {
      id: 'user-id',
      username: 'latte_lover',
      passwordHash: 'latte123',
      role: 'user',
      createdAt: new Date().toISOString()
    }
  ],
  images: [
    {
      id: 'img-1',
      url: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=1000&auto=format&fit=crop&q=80',
      title: 'Köpüklü Sabah Esintisi',
      description: 'Güne taze çekilmiş espresso çekirdekleri ve mükemmel süt köpüğü ile başlamak gibisi yok.',
      uploadedBy: 'admin-id',
      uploadedByUsername: 'admin',
      status: 'approved',
      views: 142,
      likes: 24,
      likedBy: ['user-id'],
      createdAt: new Date(Date.now() - 3600000 * 24).toISOString() // 1 gün önce
    },
    {
      id: 'img-2',
      url: 'https://images.unsplash.com/photo-1541167760496-1628856ab772?w=1000&auto=format&fit=crop&q=80',
      title: 'Latte Art Çalışmaları',
      description: 'Lale deseni denemelerimden biri. Kahve ve sütün dansı!',
      uploadedBy: 'user-id',
      uploadedByUsername: 'latte_lover',
      status: 'approved',
      views: 89,
      likes: 18,
      likedBy: [],
      createdAt: new Date(Date.now() - 3600000 * 5).toISOString() // 5 saat önce
    },
    {
      id: 'img-3',
      url: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1000&auto=format&fit=crop&q=80',
      title: 'Huzurlu Köşe',
      description: 'Favori kafemde, taze demlenmiş latte ve kitap kokusu.',
      uploadedBy: 'user-id',
      uploadedByUsername: 'latte_lover',
      status: 'approved',
      views: 205,
      likes: 45,
      likedBy: ['admin-id', 'user-id'],
      createdAt: new Date(Date.now() - 3600000 * 12).toISOString() // 12 saat önce
    }
  ],
  ads: [
    {
      id: 'ad-header',
      title: 'Espresso Perfecta - Kahve Makinesinde %20 İndirim!',
      imageUrl: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=1200&auto=format&fit=crop&q=80',
      targetUrl: 'https://example.com/espresso-machine',
      location: 'header',
      status: 'active',
      impressions: 432,
      clicks: 28,
      createdAt: new Date().toISOString()
    },
    {
      id: 'ad-sidebar-1',
      title: 'Guatemala Kahve Çekirdekleri - Taze Kavrulmuş',
      imageUrl: 'https://images.unsplash.com/photo-1447933601403-0c6688de566e?w=600&auto=format&fit=crop&q=80',
      targetUrl: 'https://example.com/guatemala-beans',
      location: 'sidebar',
      status: 'active',
      impressions: 215,
      clicks: 14,
      createdAt: new Date().toISOString()
    },
    {
      id: 'ad-footer',
      title: 'Kahve Demleme Workshop - Kayıtlar Başladı!',
      imageUrl: 'https://images.unsplash.com/photo-1498804103079-a6351b050096?w=1200&auto=format&fit=crop&q=80',
      targetUrl: 'https://example.com/coffee-workshop',
      location: 'footer',
      status: 'active',
      impressions: 112,
      clicks: 9,
      createdAt: new Date().toISOString()
    }
  ],
  settings: {
    siteName: 'LatteShare',
    maxUploadSizeMb: 5,
    registrationEnabled: true
  },
  messages: [],
  notifications: []
};

// Veritabanını Oku
export function readDb(): DatabaseSchema {
  try {
    if (!fs.existsSync(DB_PATH)) {
      writeDb(INITIAL_DATABASE);
      return INITIAL_DATABASE;
    }
    const data = fs.readFileSync(DB_PATH, 'utf-8');
    const parsed = JSON.parse(data) as DatabaseSchema;
    
    // Geçmiş veri tabanını otomatik güncelle (Migration)
    let dbUpdated = false;
    if (!parsed.settings) {
      parsed.settings = {
        siteName: 'LatteShare',
        maxUploadSizeMb: 5,
        registrationEnabled: true
      };
      dbUpdated = true;
    }
    
    if (parsed.users) {
      parsed.users.forEach(u => {
        if (!u.favorites) { u.favorites = []; dbUpdated = true; }
        if (!u.following) { u.following = []; dbUpdated = true; }
        if (!u.followers) { u.followers = []; dbUpdated = true; }
        if (!u.blockedUsers) { u.blockedUsers = []; dbUpdated = true; }
        if (u.fullName === undefined) { u.fullName = ''; dbUpdated = true; }
        if (u.bio === undefined) { u.bio = ''; dbUpdated = true; }
        if (u.avatarUrl === undefined) { u.avatarUrl = ''; dbUpdated = true; }
      });
    }

    if (!parsed.messages) {
      parsed.messages = [];
      dbUpdated = true;
    } else {
      parsed.messages.forEach(m => {
        if (m.isRead === undefined) {
          m.isRead = false;
          dbUpdated = true;
        }
      });
    }

    if (!parsed.notifications) {
      parsed.notifications = [];
      dbUpdated = true;
    }

    if (dbUpdated) {
      fs.writeFileSync(DB_PATH, JSON.stringify(parsed, null, 2), 'utf-8');
    }
    
    return parsed;
  } catch (error) {
    console.error('Veritabanı okuma hatası, varsayılan yüklendi:', error);
    return INITIAL_DATABASE;
  }
}

// Veritabanına Yaz
export function writeDb(data: DatabaseSchema): void {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (error) {
    console.error('Veritabanı yazma hatası:', error);
  }
}

// --- YARDIMCI METOTLAR ---

// Kullanıcı Kaydı
export function registerUser(username: string, passwordHash: string): User | null {
  const db = readDb();
  const lowerUsername = username.toLowerCase().trim();
  
  if (db.users.some(u => u.username.toLowerCase() === lowerUsername)) {
    return null; // Kullanıcı zaten var
  }

  const newUser: User = {
    id: 'usr_' + Math.random().toString(36).substring(2, 9),
    username: username.trim(),
    passwordHash,
    role: 'user',
    createdAt: new Date().toISOString(),
    fullName: '',
    bio: '',
    avatarUrl: '',
    favorites: [],
    following: [],
    followers: [],
    blockedUsers: []
  };

  db.users.push(newUser);
  writeDb(db);
  return newUser;
}

// Kullanıcı Girişi
export function loginUser(username: string, passwordHash: string): User | null {
  const db = readDb();
  const lowerUsername = username.toLowerCase().trim();
  const user = db.users.find(u => u.username.toLowerCase() === lowerUsername && u.passwordHash === passwordHash);
  return user || null;
}

// Resim Ekleme
export function addImage(
  url: string, 
  title: string, 
  description: string, 
  userId: string, 
  username: string,
  urls?: string[],
  postType?: 'post' | 'reel'
): ImageEntry {
  const db = readDb();
  const newImage: ImageEntry = {
    id: 'img_' + Math.random().toString(36).substring(2, 9),
    url,
    urls: urls || [url],
    title: title.trim() || 'Adsız Resim',
    description: description.trim() || '',
    uploadedBy: userId,
    uploadedByUsername: username,
    status: 'approved', // Hızlı kullanım için direkt onaylı yüklüyoruz
    views: 0,
    likes: 0,
    likedBy: [],
    postType: postType || 'post',
    createdAt: new Date().toISOString()
  };

  db.images.unshift(newImage); // En yeni resim en başta görünsün
  writeDb(db);
  return newImage;
}

// Resim Beğenme (Toggle Like)
export function toggleLikeImage(imageId: string, userId: string): { likes: number; liked: boolean } | null {
  const db = readDb();
  const image = db.images.find(img => img.id === imageId);
  if (!image) return null;

  if (!image.likedBy) {
    image.likedBy = [];
  }

  const index = image.likedBy.indexOf(userId);
  let liked = false;
  if (index === -1) {
    image.likedBy.push(userId);
    liked = true;
  } else {
    image.likedBy.splice(index, 1);
  }

  image.likes = image.likedBy.length;
  writeDb(db);
  return { likes: image.likes, liked };
}

// Resim İzlenme Artırma
export function incrementImageView(imageId: string): void {
  const db = readDb();
  const image = db.images.find(img => img.id === imageId);
  if (image) {
    image.views = (image.views || 0) + 1;
    writeDb(db);
  }
}

// Reklam Gösterim Artırma (Impression)
export function incrementAdImpression(adId: string): void {
  const db = readDb();
  const ad = db.ads.find(a => a.id === adId);
  if (ad) {
    ad.impressions = (ad.impressions || 0) + 1;
    writeDb(db);
  }
}

// Reklam Tıklama Artırma (Click)
export function incrementAdClick(adId: string): void {
  const db = readDb();
  const ad = db.ads.find(a => a.id === adId);
  if (ad) {
    ad.clicks = (ad.clicks || 0) + 1;
    writeDb(db);
  }
}

// Görsel Güncelleme (Admin veya Sahibi için)
export function updateImageDetails(
  imageId: string, 
  title: string, 
  description: string, 
  status?: 'approved' | 'pending'
): boolean {
  const db = readDb();
  const image = db.images.find(img => img.id === imageId);
  if (!image) return false;

  image.title = title.trim() || image.title;
  image.description = description.trim();
  if (status) {
    image.status = status;
  }
  
  writeDb(db);
  return true;
}

// Sistem Ayarlarını Güncelleme
export function updateSystemSettings(
  siteName: string, 
  maxUploadSizeMb: number, 
  registrationEnabled: boolean
): void {
  const db = readDb();
  db.settings = {
    siteName: siteName.trim() || 'LatteShare',
    maxUploadSizeMb: maxUploadSizeMb || 5,
    registrationEnabled: registrationEnabled
  };
  writeDb(db);
}

// Bildirim Ekle
export function addNotification(
  userId: string,
  senderId: string,
  senderUsername: string,
  type: 'like' | 'comment' | 'follow' | 'message' | 'favorite' | 'mention',
  content: string,
  imageId?: string,
  imageTitle?: string
): NotificationEntry {
  const db = readDb();
  if (!db.notifications) {
    db.notifications = [];
  }

  const newNotification: NotificationEntry = {
    id: 'ntf_' + Math.random().toString(36).substring(2, 9),
    userId,
    senderId,
    senderUsername,
    type,
    imageId,
    imageTitle,
    content,
    isRead: false,
    createdAt: new Date().toISOString()
  };

  db.notifications.unshift(newNotification); // En yeni bildirim en başta
  writeDb(db);
  return newNotification;
}
