'use server';

import { cookies } from 'next/headers';
import fs from 'fs/promises';
import path from 'path';
import { 
  readDb, 
  writeDb, 
  loginUser, 
  registerUser, 
  addImage, 
  toggleLikeImage, 
  incrementImageView,
  incrementAdImpression,
  incrementAdClick,
  updateImageDetails,
  updateSystemSettings,
  addNotification,
  User,
  ImageEntry,
  AdEntry,
  ImageComment,
  NotificationEntry,
  DirectMessage
} from './db';

// --- Oturum Yönetimi ---

export interface SessionData {
  id: string;
  username: string;
  role: 'user' | 'admin';
}

export async function getSession(): Promise<SessionData | null> {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('user_session');
    if (!sessionCookie || !sessionCookie.value) return null;
    const session = JSON.parse(sessionCookie.value) as SessionData;
    
    // Veritabanından güncel rol ve kullanıcı bilgilerini doğrula
    const db = readDb();
    const user = db.users.find(u => u.id === session.id);
    if (user) {
      session.role = user.role;
      session.username = user.username;
    }
    
    return session;
  } catch {
    return null;
  }
}

export async function loginAction(prevState: any, formData: FormData) {
  const username = formData.get('username') as string;
  const password = formData.get('password') as string;

  if (!username || !password) {
    return { success: false, error: 'Lütfen kullanıcı adı ve şifre girin.' };
  }

  const user = loginUser(username, password);
  if (!user) {
    return { success: false, error: 'Hatalı kullanıcı adı veya şifre.' };
  }

  const sessionData: SessionData = {
    id: user.id,
    username: user.username,
    role: user.role
  };

  const cookieStore = await cookies();
  cookieStore.set('user_session', JSON.stringify(sessionData), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 7, // 1 hafta
    path: '/'
  });

  return { success: true };
}

export async function registerAction(prevState: any, formData: FormData) {
  const username = formData.get('username') as string;
  const password = formData.get('password') as string;
  const confirmPassword = formData.get('confirmPassword') as string;

  if (!username || !password) {
    return { success: false, error: 'Lütfen tüm alanları doldurun.' };
  }

  if (password.length < 6) {
    return { success: false, error: 'Şifre en az 6 karakter olmalıdır.' };
  }

  if (password !== confirmPassword) {
    return { success: false, error: 'Şifreler eşleşmiyor.' };
  }

  const db = readDb();
  if (db.settings && !db.settings.registrationEnabled) {
    return { success: false, error: 'Üye kayıtları yönetici tarafından geçici olarak kapatılmıştır.' };
  }

  const user = registerUser(username, password);
  if (!user) {
    return { success: false, error: 'Bu kullanıcı adı zaten alınmış.' };
  }

  const sessionData: SessionData = {
    id: user.id,
    username: user.username,
    role: user.role
  };

  const cookieStore = await cookies();
  cookieStore.set('user_session', JSON.stringify(sessionData), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 7,
    path: '/'
  });

  return { success: true };
}

export async function logoutAction(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete('user_session');
}

// --- Resim İşlemleri ---

export async function uploadImageAction(prevState: any, formData: FormData) {
  const session = await getSession();
  if (!session) {
    return { success: false, error: 'Resim veya video yüklemek için giriş yapmalısınız.' };
  }

  const description = formData.get('description') as string || '';
  const title = (formData.get('title') as string || '').trim() || description.trim().substring(0, 40) || 'Adsız Resim';
  const postType = (formData.get('postType') as 'post' | 'reel') || 'post';
  
  // Çoklu dosya alma
  let files = formData.getAll('images') as File[];
  
  // Geriye dönük uyumluluk: 'image' parametresini de kontrol et
  if (!files || files.length === 0 || (files.length === 1 && files[0].size === 0)) {
    const singleFile = formData.get('image') as File;
    if (singleFile && singleFile.size > 0) {
      files = [singleFile];
    } else {
      return { success: false, error: 'Lütfen en az bir dosya seçin.' };
    }
  }

  try {
    const db = readDb();
    const maxMb = db.settings?.maxUploadSizeMb || 5;
    const maxBytes = maxMb * 1024 * 1024;

    const uploadDir = path.join(process.cwd(), 'public', 'uploads');
    try {
      await fs.access(uploadDir);
    } catch {
      await fs.mkdir(uploadDir, { recursive: true });
    }

    const savedUrls: string[] = [];
    let finalPostType: 'post' | 'reel' = postType;

    for (const file of files) {
      if (file.size === 0) continue;

      const isVideo = file.type.startsWith('video/');
      const isImage = file.type.startsWith('image/');

      if (!isImage && !isVideo) {
        return { success: false, error: 'Sadece resim veya video dosyaları yüklenebilir.' };
      }

      // Limit Kontrolü: Videolar için 20MB, resimler için maxMb
      const allowedSize = isVideo ? (20 * 1024 * 1024) : maxBytes;
      if (file.size > allowedSize) {
        const allowedMb = isVideo ? 20 : maxMb;
        return { success: false, error: `Dosya boyutu sınırı aşıldı. En fazla ${allowedMb} MB boyutunda dosya yükleyebilirsiniz.` };
      }

      if (isVideo) {
        finalPostType = 'reel';
      }

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      // Dosya adını benzersiz hale getir
      const ext = path.extname(file.name) || (isVideo ? '.mp4' : '.jpg');
      const filename = `${Math.random().toString(36).substring(2, 15)}${ext}`;
      const filePath = path.join(uploadDir, filename);

      await fs.writeFile(filePath, buffer);
      savedUrls.push(`/uploads/${filename}`);
    }

    if (savedUrls.length === 0) {
      return { success: false, error: 'Lütfen geçerli dosyalar yükleyin.' };
    }

    // İlk dosyayı ana url, tamamını urls dizisi olarak ekle
    const newImage = addImage(savedUrls[0], title, description, session.id, session.username, savedUrls, finalPostType);

    return { success: true, image: newImage };
  } catch (error) {
    console.error('Yükleme hatası:', error);
    return { success: false, error: 'Dosyalar kaydedilirken sunucu hatası oluştu.' };
  }
}

export async function toggleLikeAction(imageId: string) {
  const session = await getSession();
  if (!session) {
    return { success: false, error: 'Beğenmek için giriş yapmalısınız.' };
  }

  const result = toggleLikeImage(imageId, session.id);
  if (!result) {
    return { success: false, error: 'Resim bulunamadı.' };
  }

  // Bildirim gönder (eğer beğeni eklendiyse ve görsel başkasınaysa)
  if (result.liked) {
    try {
      const db = readDb();
      const image = db.images.find(img => img.id === imageId);
      if (image && image.uploadedBy !== session.id) {
        addNotification(
          image.uploadedBy,
          session.id,
          session.username,
          'like',
          'gönderini beğendi.',
          image.id,
          image.title
        );
      }
    } catch (err) {
      console.error('Beğeni bildirimi oluşturulamadı:', err);
    }
  }

  return { success: true, ...result };
}

export async function incrementViewAction(imageId: string) {
  incrementImageView(imageId);
  return { success: true };
}

// --- Reklam İşlemleri (Admin) ---

export async function incrementAdImpressionAction(adId: string) {
  incrementAdImpression(adId);
  return { success: true };
}

export async function incrementAdClickAction(adId: string) {
  incrementAdClick(adId);
  return { success: true };
}

export async function createAdAction(formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return { success: false, error: 'Bu işlem için yetkiniz yok.' };
  }

  const title = formData.get('title') as string;
  const imageUrl = formData.get('imageUrl') as string;
  const targetUrl = formData.get('targetUrl') as string;
  const location = formData.get('location') as 'header' | 'sidebar' | 'footer' | 'grid';
  
  const isDesigned = formData.get('isDesigned') === 'on' || formData.get('isDesigned') === 'true';
  const designConfigJson = formData.get('designConfigJson') as string;
  
  let designConfig = undefined;
  if (isDesigned && designConfigJson) {
    try {
      designConfig = JSON.parse(designConfigJson);
    } catch (err) {
      console.error('Failed to parse designConfigJson:', err);
      return { success: false, error: 'Tasarım verisi çözümlenemedi.' };
    }
  }

  if (isDesigned) {
    if (!title || !targetUrl || !location || !designConfig) {
      return { success: false, error: 'Lütfen tasarım reklamı için gerekli tüm alanları doldurun.' };
    }
  } else {
    if (!title || !imageUrl || !targetUrl || !location) {
      return { success: false, error: 'Lütfen reklam görseli ve diğer tüm alanları doldurun.' };
    }
  }

  const db = readDb();
  const newAd: AdEntry = {
    id: 'ad_' + Math.random().toString(36).substring(2, 9),
    title,
    imageUrl: isDesigned ? '' : imageUrl,
    targetUrl,
    location,
    status: 'active',
    impressions: 0,
    clicks: 0,
    createdAt: new Date().toISOString(),
    isDesigned,
    designConfig
  };

  db.ads.push(newAd);
  writeDb(db);

  return { success: true, ad: newAd };
}

export async function updateAdAction(adId: string, formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return { success: false, error: 'Bu işlem için yetkiniz yok.' };
  }

  const title = formData.get('title') as string;
  const imageUrl = formData.get('imageUrl') as string;
  const targetUrl = formData.get('targetUrl') as string;
  const location = formData.get('location') as 'header' | 'sidebar' | 'footer' | 'grid';
  const status = formData.get('status') as 'active' | 'inactive';

  const isDesigned = formData.get('isDesigned') === 'on' || formData.get('isDesigned') === 'true';
  const designConfigJson = formData.get('designConfigJson') as string;

  let designConfig = undefined;
  if (isDesigned && designConfigJson) {
    try {
      designConfig = JSON.parse(designConfigJson);
    } catch (err) {
      console.error('Failed to parse designConfigJson:', err);
    }
  }

  const db = readDb();
  const adIndex = db.ads.findIndex(a => a.id === adId);
  if (adIndex === -1) {
    return { success: false, error: 'Reklam bulunamadı.' };
  }

  db.ads[adIndex] = {
    ...db.ads[adIndex],
    title,
    imageUrl: isDesigned ? '' : imageUrl,
    targetUrl,
    location,
    status,
    isDesigned,
    designConfig: isDesigned ? (designConfig || db.ads[adIndex].designConfig) : undefined
  };
  writeDb(db);

  return { success: true };
}

export async function deleteAdAction(adId: string) {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return { success: false, error: 'Bu işlem için yetkiniz yok.' };
  }

  const db = readDb();
  db.ads = db.ads.filter(a => a.id !== adId);
  writeDb(db);

  return { success: true };
}

export async function deleteImageAction(imageId: string) {
  const session = await getSession();
  if (!session) {
    return { success: false, error: 'Bu işlem için yetkiniz yok.' };
  }

  const db = readDb();
  const image = db.images.find(img => img.id === imageId);
  if (!image) {
    return { success: false, error: 'Resim bulunamadı.' };
  }

  // Sadece yükleyen kişi veya admin silebilir
  if (image.uploadedBy !== session.id && session.role !== 'admin') {
    return { success: false, error: 'Bu resmi silme yetkiniz yok.' };
  }

  // Dosyayı sunucudan silmeye çalış (eğer yerel yükleme ise)
  if (image.url.startsWith('/uploads/')) {
    try {
      const filePath = path.join(process.cwd(), 'public', image.url);
      await fs.unlink(filePath);
    } catch (err) {
      console.error('Dosya silinemedi:', err);
    }
  }

  db.images = db.images.filter(img => img.id !== imageId);
  writeDb(db);

  return { success: true };
}

export async function getUsersAction() {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    throw new Error('Yetkisiz erişim');
  }
  const db = readDb();
  // Şifreleri güvenlik için gönderme
  return db.users.map(u => ({ id: u.id, username: u.username, role: u.role, createdAt: u.createdAt }));
}

export async function toggleUserRoleAction(userId: string) {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return { success: false, error: 'Bu işlem için yetkiniz yok.' };
  }

  const db = readDb();
  const user = db.users.find(u => u.id === userId);
  if (!user) {
    return { success: false, error: 'Kullanıcı bulunamadı.' };
  }

  if (user.id === session.id) {
    return { success: false, error: 'Kendi yetkinizi değiştiremezsiniz.' };
  }

  user.role = user.role === 'admin' ? 'user' : 'admin';
  writeDb(db);

  return { success: true, newRole: user.role };
}

// --- Görsel Bilgilerini Güncelleme Action ---
export async function updateImageAction(imageId: string, prevState: any, formData: FormData) {
  const session = await getSession();
  if (!session) {
    return { success: false, error: 'Bu işlem için giriş yapmalısınız.' };
  }

  const title = formData.get('title') as string;
  const description = formData.get('description') as string;
  const status = formData.get('status') as 'approved' | 'pending';

  const db = readDb();
  const image = db.images.find(img => img.id === imageId);
  if (!image) {
    return { success: false, error: 'Görsel bulunamadı.' };
  }

  // Sadece sahibi veya admin düzenleyebilir
  if (image.uploadedBy !== session.id && session.role !== 'admin') {
    return { success: false, error: 'Bu görseli düzenleme yetkiniz yok.' };
  }

  // Admin değilse durumunu değiştiremez, eski değerini korur
  const targetStatus = session.role === 'admin' ? status : image.status;

  const success = updateImageDetails(imageId, title, description, targetStatus);
  if (!success) {
    return { success: false, error: 'Güncelleme yapılamadı.' };
  }

  return { success: true };
}

// --- Sistem Ayarlarını Güncelleme Action ---
export async function updateSettingsAction(prevState: any, formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== 'admin') {
    return { success: false, error: 'Bu işlem için yetkiniz yok.' };
  }

  const siteName = formData.get('siteName') as string;
  const maxUploadSizeMb = parseInt(formData.get('maxUploadSizeMb') as string) || 5;
  const registrationEnabled = formData.get('registrationEnabled') === 'true' || formData.get('registrationEnabled') === 'on';

  try {
    updateSystemSettings(siteName, maxUploadSizeMb, registrationEnabled);
    return { success: true };
  } catch (error) {
    console.error('Settings update error:', error);
    return { success: false, error: 'Ayarlar güncellenirken bir hata oluştu.' };
  }
}

// --- Yorum İşlemleri (YouTube Tarzı) ---

export async function addCommentAction(
  imageId: string, 
  content: string, 
  parentId?: string, 
  replyToUsername?: string
) {
  const session = await getSession();
  if (!session) {
    return { success: false, error: 'Yorum yazmak için giriş yapmalısınız.' };
  }

  if (!content || !content.trim()) {
    return { success: false, error: 'Yorum içeriği boş olamaz.' };
  }

  const db = readDb();
  const image = db.images.find(img => img.id === imageId);
  if (!image) {
    return { success: false, error: 'Görsel bulunamadı.' };
  }

  const uploader = db.users.find(u => u.id === image.uploadedBy);
  const currentUser = db.users.find(u => u.id === session.id);
  const isBlockedByUploader = uploader?.blockedUsers?.includes(session.id) || false;
  const hasBlockedUploader = currentUser?.blockedUsers?.includes(image.uploadedBy) || false;

  if (isBlockedByUploader || hasBlockedUploader) {
    return { success: false, error: 'Engelleme nedeniyle bu görsele yorum yazamazsınız.' };
  }

  if (!image.comments) {
    image.comments = [];
  }

  const newComment: ImageComment = {
    id: 'cmt_' + Math.random().toString(36).substring(2, 9),
    imageId,
    userId: session.id,
    username: session.username,
    content: content.trim(),
    likes: 0,
    likedBy: [],
    createdAt: new Date().toISOString(),
    parentId: parentId || undefined,
    replyToUsername: replyToUsername || undefined
  };

  image.comments.push(newComment);
  writeDb(db);

  // Bildirim gönder
  try {
    // 1. Standart Yorum Bildirimleri
    if (parentId) {
      // Yanıt bildirimi
      const parentComment = image.comments.find(c => c.id === parentId);
      if (parentComment && parentComment.userId !== session.id) {
        addNotification(
          parentComment.userId,
          session.id,
          session.username,
          'comment',
          `yorumuna yanıt verdi: "${content.trim().substring(0, 30)}${content.trim().length > 30 ? '...' : ''}"`,
          image.id,
          image.title
        );
      }
    } else {
      // Ana yorum bildirimi
      if (image.uploadedBy !== session.id) {
        addNotification(
          image.uploadedBy,
          session.id,
          session.username,
          'comment',
          `gönderine yorum yaptı: "${content.trim().substring(0, 30)}${content.trim().length > 30 ? '...' : ''}"`,
          image.id,
          image.title
        );
      }
    }

    // 2. Bahsedilme (Mention) Bildirimleri
    const mentionRegex = /@([a-zA-Z0-9_ğüşıöçĞÜŞİÖÇ]+)/g;
    const matches = [...content.trim().matchAll(mentionRegex)];
    const usernames = [...new Set(matches.map(m => m[1].toLowerCase()))];

    usernames.forEach(username => {
      const targetUser = db.users.find(u => u.username.toLowerCase() === username);
      const isPostOwner = targetUser && targetUser.id === image.uploadedBy && !parentId;
      const isParentAuthor = parentId && targetUser && targetUser.id === image.comments?.find(c => c.id === parentId)?.userId;

      if (targetUser && targetUser.id !== session.id && !isPostOwner && !isParentAuthor) {
        addNotification(
          targetUser.id,
          session.id,
          session.username,
          'mention',
          `bir yorumda senden bahsetti: "${content.trim().substring(0, 30)}${content.trim().length > 30 ? '...' : ''}"`,
          image.id,
          image.title
        );
      }
    });
  } catch (err) {
    console.error('Yorum bildirimi oluşturulamadı:', err);
  }

  return { success: true, comment: newComment };
}

export async function deleteCommentAction(imageId: string, commentId: string) {
  const session = await getSession();
  if (!session) {
    return { success: false, error: 'Bu işlem için giriş yapmalısınız.' };
  }

  const db = readDb();
  const image = db.images.find(img => img.id === imageId);
  if (!image || !image.comments) {
    return { success: false, error: 'Görsel veya yorum bulunamadı.' };
  }

  const comment = image.comments.find(c => c.id === commentId);
  if (!comment) {
    return { success: false, error: 'Yorum bulunamadı.' };
  }

  // Yetki Kontrolü: Yorum yazarı, görsel sahibi veya admin silebilir
  const isCommentAuthor = comment.userId === session.id;
  const isImageOwner = image.uploadedBy === session.id;
  const isAdmin = session.role === 'admin';

  if (!isCommentAuthor && !isImageOwner && !isAdmin) {
    return { success: false, error: 'Bu yorumu silme yetkiniz yok.' };
  }

  // Eğer ana yorum siliniyorsa, ona verilmiş tüm yanıtları da sil
  if (!comment.parentId) {
    image.comments = image.comments.filter(
      c => c.id !== commentId && c.parentId !== commentId
    );
  } else {
    // Sadece yanıtı sil
    image.comments = image.comments.filter(c => c.id !== commentId);
  }

  writeDb(db);
  return { success: true };
}

export async function likeCommentAction(imageId: string, commentId: string) {
  const session = await getSession();
  if (!session) {
    return { success: false, error: 'Beğenmek için giriş yapmalısınız.' };
  }

  const db = readDb();
  const image = db.images.find(img => img.id === imageId);
  if (!image || !image.comments) {
    return { success: false, error: 'Görsel veya yorum bulunamadı.' };
  }

  const comment = image.comments.find(c => c.id === commentId);
  if (!comment) {
    return { success: false, error: 'Yorum bulunamadı.' };
  }

  if (!comment.likedBy) {
    comment.likedBy = [];
  }

  const index = comment.likedBy.indexOf(session.id);
  let liked = false;
  if (index === -1) {
    comment.likedBy.push(session.id);
    liked = true;
  } else {
    comment.likedBy.splice(index, 1);
  }

  comment.likes = comment.likedBy.length;
  writeDb(db);

  return { success: true, likes: comment.likes, liked };
}

export async function heartCommentAction(imageId: string, commentId: string) {
  const session = await getSession();
  if (!session) {
    return { success: false, error: 'Giriş yapmalısınız.' };
  }

  const db = readDb();
  const image = db.images.find(img => img.id === imageId);
  if (!image || !image.comments) {
    return { success: false, error: 'Görsel veya yorum bulunamadı.' };
  }

  // Yalnızca görsel sahibi kalpleme yapabilir
  if (image.uploadedBy !== session.id) {
    return { success: false, error: 'Sadece görsel sahibi bu yoruma kalp bırakabilir.' };
  }

  const comment = image.comments.find(c => c.id === commentId);
  if (!comment) {
    return { success: false, error: 'Yorum bulunamadı.' };
  }

  comment.isHeartedByOwner = !comment.isHeartedByOwner;
  writeDb(db);

  return { success: true, isHeartedByOwner: comment.isHeartedByOwner };
}

export async function pinCommentAction(imageId: string, commentId: string) {
  const session = await getSession();
  if (!session) {
    return { success: false, error: 'Giriş yapmalısınız.' };
  }

  const db = readDb();
  const image = db.images.find(img => img.id === imageId);
  if (!image || !image.comments) {
    return { success: false, error: 'Görsel veya yorum bulunamadı.' };
  }

  // Yalnızca görsel sahibi sabitleme yapabilir
  if (image.uploadedBy !== session.id) {
    return { success: false, error: 'Sadece görsel sahibi yorum sabitleyebilir.' };
  }

  const comment = image.comments.find(c => c.id === commentId);
  if (!comment) {
    return { success: false, error: 'Yorum bulunamadı.' };
  }

  // Sadece ana yorumlar sabitlenebilir
  if (comment.parentId) {
    return { success: false, error: 'Sadece ana yorumlar sabitlenebilir.' };
  }

  const newPinState = !comment.isPinned;

  // Diğer tüm sabitlenmiş yorumları kaldır (Yalnızca 1 yorum sabitlenebilir)
  if (newPinState) {
    image.comments.forEach(c => {
      if (c.id !== commentId) {
        c.isPinned = false;
      }
    });
  }

  comment.isPinned = newPinState;
  writeDb(db);

  return { success: true, isPinned: comment.isPinned };
}

// --- Favori ve Sosyal İşlemler ---

export async function toggleFavoriteAction(imageId: string) {
  const session = await getSession();
  if (!session) {
    return { success: false, error: 'Resimleri favorilere eklemek için giriş yapmalısınız.' };
  }

  const db = readDb();
  const image = db.images.find(img => img.id === imageId);
  if (!image) {
    return { success: false, error: 'Görsel bulunamadı.' };
  }

  const userIndex = db.users.findIndex(u => u.id === session.id);
  if (userIndex === -1) {
    return { success: false, error: 'Kullanıcı bulunamadı.' };
  }

  const user = db.users[userIndex];
  if (!user.favorites) {
    user.favorites = [];
  }

  const favIndex = user.favorites.indexOf(imageId);
  let favorited = false;
  if (favIndex === -1) {
    user.favorites.push(imageId);
    favorited = true;
  } else {
    user.favorites.splice(favIndex, 1);
  }

  writeDb(db);
  return { success: true, favorited };
}

export async function toggleFollowAction(targetUsername: string) {
  const session = await getSession();
  if (!session) {
    return { success: false, error: 'Kullanıcıları takip etmek için giriş yapmalısınız.' };
  }

  const db = readDb();
  const currentUserIndex = db.users.findIndex(u => u.id === session.id);
  const targetUserIndex = db.users.findIndex(u => u.username.toLowerCase() === targetUsername.toLowerCase());

  if (currentUserIndex === -1 || targetUserIndex === -1) {
    return { success: false, error: 'Kullanıcı bulunamadı.' };
  }

  if (session.id === db.users[targetUserIndex].id) {
    return { success: false, error: 'Kendinizi takip edemezsiniz.' };
  }

  const currentUser = db.users[currentUserIndex];
  const targetUser = db.users[targetUserIndex];

  if (!currentUser.following) currentUser.following = [];
  if (!targetUser.followers) targetUser.followers = [];

  const followingIndex = currentUser.following.indexOf(targetUser.id);
  let following = false;

  if (followingIndex === -1) {
    currentUser.following.push(targetUser.id);
    targetUser.followers.push(currentUser.id);
    following = true;
  } else {
    currentUser.following.splice(followingIndex, 1);
    const followerIndex = targetUser.followers.indexOf(currentUser.id);
    if (followerIndex !== -1) {
      targetUser.followers.splice(followerIndex, 1);
    }
  }

  writeDb(db);

  // Bildirim gönder (eğer takip işlemi başarılıysa ve yeni bir takipse)
  if (following) {
    try {
      addNotification(
        targetUser.id,
        session.id,
        session.username,
        'follow',
        'seni takip etmeye başladı.'
      );
    } catch (err) {
      console.error('Takip bildirimi oluşturulamadı:', err);
    }
  }

  return {
    success: true,
    following,
    followersCount: (targetUser.followers || []).length,
    followingCount: (targetUser.following || []).length
  };
}

export async function updateProfileAction(prevState: any, formData: FormData) {
  const session = await getSession();
  if (!session) {
    return { success: false, error: 'Profilinizi düzenlemek için giriş yapmalısınız.' };
  }

  const fullName = formData.get('fullName') as string;
  const bio = formData.get('bio') as string;
  const website = formData.get('website') as string;
  const avatarFile = formData.get('avatarFile') as File | null;

  const db = readDb();
  const userIndex = db.users.findIndex(u => u.id === session.id);
  if (userIndex === -1) {
    return { success: false, error: 'Kullanıcı bulunamadı.' };
  }

  const user = db.users[userIndex];
  user.fullName = (fullName || '').trim();
  user.bio = (bio || '').trim();
  user.website = (website || '').trim();

  // Profil resmi yüklendiyse sunucuya kaydet
  if (avatarFile && avatarFile.size > 0) {
    try {
      // Sadece JPEG ve PNG formatlarına izin ver
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
      if (!allowedTypes.includes(avatarFile.type)) {
        return { success: false, error: 'Profil resmi sadece JPEG veya PNG formatında olmalıdır.' };
      }

      // Dosya boyutu sınırı (2 MB)
      const maxBytes = 2 * 1024 * 1024;
      if (avatarFile.size > maxBytes) {
        return { success: false, error: 'Profil resmi boyutu en fazla 2 MB olabilir.' };
      }

      const bytes = await avatarFile.arrayBuffer();
      const buffer = Buffer.from(bytes);

      const uploadDir = path.join(process.cwd(), 'public', 'uploads');
      try {
        await fs.access(uploadDir);
      } catch {
        await fs.mkdir(uploadDir, { recursive: true });
      }

      const ext = path.extname(avatarFile.name) || '.jpg';
      const filename = `avatar_${session.id}_${Math.random().toString(36).substring(2, 9)}${ext}`;
      const filePath = path.join(uploadDir, filename);

      await fs.writeFile(filePath, buffer);

      // Eski yerel profil resmini temizle
      if (user.avatarUrl && user.avatarUrl.startsWith('/uploads/avatar_')) {
        try {
          const oldPath = path.join(process.cwd(), 'public', user.avatarUrl);
          await fs.unlink(oldPath);
        } catch {
          // Yoksay
        }
      }

      user.avatarUrl = `/uploads/${filename}`;
    } catch (error) {
      console.error('Profil resmi yükleme hatası:', error);
      return { success: false, error: 'Profil resmi yüklenirken sunucu hatası oluştu.' };
    }
  } else {
    // Alternatif olarak URL gönderildiyse ve dosya yoksa URL'i ata
    const avatarUrl = formData.get('avatarUrl') as string;
    if (avatarUrl !== null) {
      user.avatarUrl = (avatarUrl || '').trim();
    }
  }

  writeDb(db);
  return { success: true };
}

export async function toggleBlockUserAction(targetUsername: string) {
  const session = await getSession();
  if (!session) {
    return { success: false, error: 'Kullanıcıları engellemek için giriş yapmalısınız.' };
  }

  const db = readDb();
  const currentUserIndex = db.users.findIndex(u => u.id === session.id);
  const targetUserIndex = db.users.findIndex(u => u.username.toLowerCase() === targetUsername.toLowerCase());

  if (currentUserIndex === -1 || targetUserIndex === -1) {
    return { success: false, error: 'Kullanıcı bulunamadı.' };
  }

  if (session.id === db.users[targetUserIndex].id) {
    return { success: false, error: 'Kendinizi engelleyemezsiniz.' };
  }

  const currentUser = db.users[currentUserIndex];
  const targetUser = db.users[targetUserIndex];

  if (!currentUser.blockedUsers) currentUser.blockedUsers = [];
  if (!targetUser.blockedUsers) targetUser.blockedUsers = [];

  const blockIndex = currentUser.blockedUsers.indexOf(targetUser.id);
  let blocked = false;

  if (blockIndex === -1) {
    currentUser.blockedUsers.push(targetUser.id);
    blocked = true;

    // Engelleme anında takip ilişkisini her iki yönde de kaldır
    if (currentUser.following) {
      currentUser.following = currentUser.following.filter(id => id !== targetUser.id);
    }
    if (currentUser.followers) {
      currentUser.followers = currentUser.followers.filter(id => id !== targetUser.id);
    }
    if (targetUser.following) {
      targetUser.following = targetUser.following.filter(id => id !== currentUser.id);
    }
    if (targetUser.followers) {
      targetUser.followers = targetUser.followers.filter(id => id !== currentUser.id);
    }
  } else {
    currentUser.blockedUsers.splice(blockIndex, 1);
  }

  writeDb(db);
  return { success: true, blocked };
}

export async function sendDirectMessageAction(
  receiverUsername: string,
  content: string,
  replyToMessageId?: string,
  replyToMessageSender?: string,
  replyToMessageText?: string
) {
  const session = await getSession();
  if (!session) {
    return { success: false, error: 'Mesaj göndermek için giriş yapmalısınız.' };
  }

  if (!content || !content.trim()) {
    return { success: false, error: 'Mesaj içeriği boş olamaz.' };
  }

  const db = readDb();
  const currentUser = db.users.find(u => u.id === session.id);
  const receiverUser = db.users.find(u => u.username.toLowerCase() === receiverUsername.toLowerCase());

  if (!currentUser || !receiverUser) {
    return { success: false, error: 'Kullanıcı bulunamadı.' };
  }

  // Karşılıklı engelleme kontrolü
  const isBlockedByReceiver = receiverUser.blockedUsers?.includes(currentUser.id);
  const hasBlockedReceiver = currentUser.blockedUsers?.includes(receiverUser.id);

  if (isBlockedByReceiver || hasBlockedReceiver) {
    return { success: false, error: 'Bu kullanıcı ile engelleme nedeniyle mesajlaşamazsınız.' };
  }

  if (!db.messages) {
    db.messages = [];
  }

  const newMessage: DirectMessage = {
    id: 'msg_' + Math.random().toString(36).substring(2, 9),
    senderId: currentUser.id,
    senderUsername: currentUser.username,
    receiverId: receiverUser.id,
    receiverUsername: receiverUser.username,
    content: content.trim(),
    replyToMessageId,
    replyToMessageSender,
    replyToMessageText,
    isRead: false,
    createdAt: new Date().toISOString()
  };

  db.messages.push(newMessage);

  // Bildirim gönder (mesaj alındı bildirimi)
  try {
    addNotification(
      receiverUser.id,
      currentUser.id,
      currentUser.username,
      'message',
      'sana bir mesaj gönderdi.'
    );

    // Bahsedilme (Mention) Bildirimleri
    const mentionRegex = /@([a-zA-Z0-9_ğüşıöçĞÜŞİÖÇ]+)/g;
    const matches = [...content.trim().matchAll(mentionRegex)];
    const usernames = [...new Set(matches.map(m => m[1].toLowerCase()))];

    usernames.forEach(username => {
      const targetUser = db.users.find(u => u.username.toLowerCase() === username);
      if (targetUser && targetUser.id !== currentUser.id && targetUser.id !== receiverUser.id) {
        addNotification(
          targetUser.id,
          currentUser.id,
          currentUser.username,
          'mention',
          `bir mesajda senden bahsetti: "${content.trim().substring(0, 30)}${content.trim().length > 30 ? '...' : ''}"`
        );
      }
    });
  } catch (err) {
    console.error('Mesaj bildirimi oluşturulamadı:', err);
  }

  writeDb(db);

  return { success: true, message: newMessage };
}

export async function getDirectMessagesAction(chatPartnerUsername: string) {
  const session = await getSession();
  if (!session) {
    return { success: false, error: 'Mesajları görmek için giriş yapmalısınız.' };
  }

  const db = readDb();
  const currentUser = db.users.find(u => u.id === session.id);
  const partnerUser = db.users.find(u => u.username.toLowerCase() === chatPartnerUsername.toLowerCase());

  if (!currentUser || !partnerUser) {
    return { success: false, error: 'Kullanıcı bulunamadı.' };
  }

  if (!db.messages) {
    db.messages = [];
  }

  // Mesajları okundu olarak işaretle
  let dbChanged = false;
  db.messages.forEach(msg => {
    if (msg.senderId === partnerUser.id && msg.receiverId === currentUser.id && !msg.isRead) {
      msg.isRead = true;
      dbChanged = true;
    }
  });

  if (dbChanged) {
    writeDb(db);
  }

  const chatMessages = db.messages.filter(msg => 
    (msg.senderId === currentUser.id && msg.receiverId === partnerUser.id) ||
    (msg.senderId === partnerUser.id && msg.receiverId === currentUser.id)
  ).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  return { success: true, messages: chatMessages };
}

export async function sendDirectMessageWithImageAction(formData: FormData) {
  const session = await getSession();
  if (!session) {
    return { success: false, error: 'Mesaj göndermek için giriş yapmalısınız.' };
  }

  const receiverUsername = formData.get('receiverUsername') as string;
  const imageFile = formData.get('imageFile') as File | null;
  const replyToMessageId = formData.get('replyToMessageId') as string || undefined;
  const replyToMessageSender = formData.get('replyToMessageSender') as string || undefined;
  const replyToMessageText = formData.get('replyToMessageText') as string || undefined;

  if (!receiverUsername || !imageFile || imageFile.size === 0) {
    return { success: false, error: 'Eksik bilgi veya geçersiz görsel.' };
  }

  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
  if (!allowedTypes.includes(imageFile.type)) {
    return { success: false, error: 'Görsel formatı sadece JPEG veya PNG olmalıdır.' };
  }

  const maxBytes = 2 * 1024 * 1024;
  if (imageFile.size > maxBytes) {
    return { success: false, error: 'Görsel boyutu en fazla 2 MB olabilir.' };
  }

  try {
    const db = readDb();
    const currentUser = db.users.find(u => u.id === session.id);
    const receiverUser = db.users.find(u => u.username.toLowerCase() === receiverUsername.toLowerCase());

    if (!currentUser || !receiverUser) {
      return { success: false, error: 'Kullanıcı bulunamadı.' };
    }

    const isBlockedByReceiver = receiverUser.blockedUsers?.includes(currentUser.id);
    const hasBlockedReceiver = currentUser.blockedUsers?.includes(receiverUser.id);
    if (isBlockedByReceiver || hasBlockedReceiver) {
      return { success: false, error: 'Bu kullanıcı ile engelleme nedeniyle mesajlaşamazsınız.' };
    }

    const bytes = await imageFile.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const uploadDir = path.join(process.cwd(), 'public', 'uploads');
    try {
      await fs.access(uploadDir);
    } catch {
      await fs.mkdir(uploadDir, { recursive: true });
    }

    const ext = path.extname(imageFile.name) || '.jpg';
    const filename = `dm_${session.id}_${Math.random().toString(36).substring(2, 9)}${ext}`;
    const filePath = path.join(uploadDir, filename);

    await fs.writeFile(filePath, buffer);
    const imageUrl = `/uploads/${filename}`;

    if (!db.messages) {
      db.messages = [];
    }

    const newMessage: DirectMessage = {
      id: 'msg_' + Math.random().toString(36).substring(2, 9),
      senderId: currentUser.id,
      senderUsername: currentUser.username,
      receiverId: receiverUser.id,
      receiverUsername: receiverUser.username,
      content: '[Fotoğraf]',
      imageUrl,
      replyToMessageId,
      replyToMessageSender,
      replyToMessageText,
      isRead: false,
      createdAt: new Date().toISOString()
    };

    db.messages.push(newMessage);
    writeDb(db);

    // Bildirim gönder
    try {
      addNotification(
        receiverUser.id,
        currentUser.id,
        currentUser.username,
        'message',
        'sana bir fotoğraf gönderdi.'
      );
    } catch (err) {
      console.error('Mesaj bildirimi oluşturulamadı:', err);
    }

    return { success: true, message: newMessage };
  } catch (error) {
    console.error('DM resim gönderme hatası:', error);
    return { success: false, error: 'Resim yüklenirken hata oluştu.' };
  }
}

export async function deleteDirectMessageAction(messageId: string) {
  const session = await getSession();
  if (!session) {
    return { success: false, error: 'Giriş yapmalısınız.' };
  }

  const db = readDb();
  if (!db.messages) {
    db.messages = [];
  }

  const msgIndex = db.messages.findIndex(m => m.id === messageId);
  if (msgIndex === -1) {
    return { success: false, error: 'Mesaj bulunamadı.' };
  }

  const message = db.messages[msgIndex];
  if (message.senderId !== session.id) {
    return { success: false, error: 'Sadece kendi mesajlarınızı silebilirsiniz.' };
  }

  // Eğer resim mesajıysa dosyayı diskten silmeye çalışalım
  if (message.imageUrl && message.imageUrl.startsWith('/uploads/dm_')) {
    try {
      const filePath = path.join(process.cwd(), 'public', message.imageUrl);
      await fs.unlink(filePath);
    } catch (err) {
      console.error('Mesaj resmi silinemedi:', err);
    }
  }

  db.messages.splice(msgIndex, 1);
  writeDb(db);

  return { success: true };
}

export async function toggleMessageReactionAction(messageId: string, reaction: string) {
  const session = await getSession();
  if (!session) {
    return { success: false, error: 'Giriş yapmalısınız.' };
  }

  const db = readDb();
  if (!db.messages) {
    db.messages = [];
  }

  const msgIndex = db.messages.findIndex(m => m.id === messageId);
  if (msgIndex === -1) {
    return { success: false, error: 'Mesaj bulunamadı.' };
  }

  const message = db.messages[msgIndex];
  // Reaksiyonu koy/kaldır (toggle)
  if (message.reaction === reaction) {
    message.reaction = undefined;
  } else {
    message.reaction = reaction;
  }

  writeDb(db);
  return { success: true, reaction: message.reaction };
}

export async function getNotificationsAction() {
  const session = await getSession();
  if (!session) {
    return { success: false, error: 'Giriş yapmalısınız.' };
  }

  const db = readDb();
  if (!db.notifications) {
    db.notifications = [];
  }

  const myNotifications = db.notifications.filter(n => n.userId === session.id);
  return { success: true, notifications: myNotifications };
}

export async function markNotificationsAsReadAction() {
  const session = await getSession();
  if (!session) {
    return { success: false, error: 'Giriş yapmalısınız.' };
  }

  const db = readDb();
  if (!db.notifications) {
    db.notifications = [];
  }

  let dbChanged = false;
  db.notifications.forEach(n => {
    if (n.userId === session.id && !n.isRead) {
      n.isRead = true;
      dbChanged = true;
    }
  });

  if (dbChanged) {
    writeDb(db);
  }

  return { success: true };
}

export async function incrementShareAction(imageId: string) {
  const db = readDb();
  const image = db.images.find(img => img.id === imageId);
  if (!image) {
    return { success: false, error: 'Görsel bulunamadı.' };
  }

  image.shares = (image.shares || 0) + 1;
  writeDb(db);

  return { success: true, shares: image.shares };
}

export async function getUsersForMentionAction() {
  const session = await getSession();
  if (!session) {
    return { success: false, error: 'Giriş yapmalısınız.' };
  }

  try {
    const db = readDb();
    const currentUser = db.users.find(u => u.id === session.id);
    if (!currentUser) {
      return { success: false, error: 'Kullanıcı bulunamadı.' };
    }

    // Filtreleme: Engelleme ilişkisi olmayan tüm kullanıcılar
    const mentionableUsers = db.users
      .filter(u => {
        const blockedByMe = currentUser.blockedUsers?.includes(u.id);
        const blockedByThem = u.blockedUsers?.includes(currentUser.id);
        return !blockedByMe && !blockedByThem;
      })
      .map(u => ({
        username: u.username,
        fullName: u.fullName || '',
        avatarUrl: u.avatarUrl || ''
      }));

    return { success: true, users: mentionableUsers };
  } catch (err) {
    console.error('getUsersForMentionAction error:', err);
    return { success: false, error: 'Kullanıcı listesi alınamadı.' };
  }
}

export async function getRecentChatPartnersAction() {
  const session = await getSession();
  if (!session) {
    return { success: false, error: 'Giriş yapmalısınız.' };
  }

  try {
    const db = readDb();
    const currentUser = db.users.find(u => u.id === session.id);
    if (!currentUser) {
      return { success: false, error: 'Kullanıcı bulunamadı.' };
    }

    const messages = db.messages || [];
    const chatPartners = new Set<string>();

    messages.forEach(msg => {
      if (msg.senderId === session.id) {
        chatPartners.add(msg.receiverUsername);
      } else if (msg.receiverId === session.id) {
        chatPartners.add(msg.senderUsername);
      }
    });

    const followingUserIds = currentUser.following || [];
    const followingUsernames = followingUserIds.map(id => db.users.find(u => u.id === id)?.username).filter(Boolean) as string[];
    
    const combinedUsernames = Array.from(new Set([...chatPartners, ...followingUsernames]));

    const finalUsers = combinedUsernames
      .map(username => db.users.find(usr => usr.username.toLowerCase() === username.toLowerCase()))
      .filter((u): u is User => {
        if (!u) return false;
        if (u.id === session.id) return false;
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

    return { success: true, users: finalUsers };
  } catch (err) {
    console.error('getRecentChatPartnersAction error:', err);
    return { success: false, error: 'Kullanıcı listesi alınamadı.' };
  }
}

export async function sharePostToUsersAction(imageId: string, targetUsernames: string[]) {
  const session = await getSession();
  if (!session) {
    return { success: false, error: 'Giriş yapmalısınız.' };
  }

  const db = readDb();
  const currentUser = db.users.find(u => u.id === session.id);
  const image = db.images.find(img => img.id === imageId);

  if (!currentUser || !image) {
    return { success: false, error: 'Kullanıcı veya görsel bulunamadı.' };
  }

  try {
    let sentCount = 0;
    targetUsernames.forEach(username => {
      const receiverUser = db.users.find(u => u.username.toLowerCase() === username.toLowerCase());
      if (!receiverUser) return;

      const isBlockedByReceiver = receiverUser.blockedUsers?.includes(currentUser.id);
      const hasBlockedReceiver = currentUser.blockedUsers?.includes(receiverUser.id);
      if (isBlockedByReceiver || hasBlockedReceiver) return;

      if (!db.messages) db.messages = [];

      const postData = {
        id: image.id,
        title: image.title,
        url: image.url,
        uploadedByUsername: image.uploadedByUsername
      };
      const messageContent = `__SHARED_POST__:${JSON.stringify(postData)}`;

      const newMessage = {
        id: 'msg_' + Math.random().toString(36).substring(2, 9),
        senderId: currentUser.id,
        senderUsername: currentUser.username,
        receiverId: receiverUser.id,
        receiverUsername: receiverUser.username,
        content: messageContent,
        isRead: false,
        createdAt: new Date().toISOString()
      };

      db.messages.push(newMessage);
      sentCount++;

      addNotification(
        receiverUser.id,
        currentUser.id,
        currentUser.username,
        'message',
        `sana bir gönderi paylaştı: "${image.title}"`
      );
    });

    if (sentCount > 0) {
      image.shares = (image.shares || 0) + 1;
      writeDb(db);
      return { success: true, shares: image.shares };
    }

    return { success: false, error: 'Gönderilebilecek kullanıcı bulunamadı.' };
  } catch (err) {
    console.error('sharePostToUsersAction error:', err);
    return { success: false, error: 'Gönderi paylaşılırken hata oluştu.' };
  }
}

export async function removeFollowerAction(followerUsername: string) {
  const session = await getSession();
  if (!session) {
    return { success: false, error: 'Giriş yapmalısınız.' };
  }

  const db = readDb();
  const currentUser = db.users.find(u => u.id === session.id);
  const followerUser = db.users.find(u => u.username.toLowerCase() === followerUsername.toLowerCase());

  if (!currentUser || !followerUser) {
    return { success: false, error: 'Kullanıcı bulunamadı.' };
  }

  // Remove followerUser.id from currentUser.followers
  if (currentUser.followers) {
    currentUser.followers = currentUser.followers.filter(id => id !== followerUser.id);
  }

  // Remove currentUser.id from followerUser.following
  if (followerUser.following) {
    followerUser.following = followerUser.following.filter(id => id !== currentUser.id);
  }

  writeDb(db);
  return { success: true };
}

