'use client';

import React, { useState, useTransition } from 'react';
import { 
  BarChart3, 
  Image as ImageIcon, 
  Megaphone, 
  Users, 
  Settings,
  Trash2, 
  Plus, 
  Power, 
  Eye, 
  ThumbsUp, 
  ArrowUpRight,
  Edit2,
  X,
  Loader2,
  CheckCircle,
  HelpCircle,
  Lock,
  Unlock,
  Sparkles
} from 'lucide-react';
import { 
  deleteImageAction, 
  deleteAdAction, 
  createAdAction, 
  updateAdAction, 
  toggleUserRoleAction,
  updateImageAction,
  updateSettingsAction
} from '@/lib/actions';
import styles from './AdminPanel.module.css';
import AdCanvasDesigner from './AdCanvasDesigner';

interface AdminPanelProps {
  initialImages: any[];
  initialAds: any[];
  initialUsers: any[];
  initialSettings: {
    siteName: string;
    maxUploadSizeMb: number;
    registrationEnabled: boolean;
  };
}

export default function AdminPanel({ 
  initialImages, 
  initialAds, 
  initialUsers,
  initialSettings 
}: AdminPanelProps) {
  // Tab Yönetimi
  const [activeTab, setActiveTab] = useState<'overview' | 'images' | 'ads' | 'users' | 'analytics' | 'settings' | 'designer'>('overview');
  
  // Yerel Tablo ve Ayar Durumları
  const [images, setImages] = useState(initialImages);
  const [ads, setAds] = useState(initialAds);
  const [users, setUsers] = useState(initialUsers);
  const [siteSettings, setSiteSettings] = useState(initialSettings || {
    siteName: 'LatteShare',
    maxUploadSizeMb: 5,
    registrationEnabled: true
  });
  
  // Düzenleme Modalı Durumu
  const [editingImage, setEditingImage] = useState<any | null>(null);

  // Özel Reklam Tasarla Aktif mi?
  const [customAdEnabled, setCustomAdEnabled] = useState(false);

  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const [settingsSuccess, setSettingsSuccess] = useState(false);

  // İstatistikleri Hesapla
  const totalImages = images.length;
  const totalUsers = users.length;
  const totalAdImpressions = ads.reduce((sum, ad) => sum + (ad.impressions || 0), 0);
  const totalAdClicks = ads.reduce((sum, ad) => sum + (ad.clicks || 0), 0);
  const globalAdCTR = totalAdImpressions > 0 ? ((totalAdClicks / totalAdImpressions) * 100).toFixed(2) : '0.00';

  // --- İŞLEMLER ---

  // Resim Silme
  const handleDeleteImage = async (imageId: string) => {
    if (!confirm('Bu resmi silmek istediğinize emin misiniz?')) return;
    
    startTransition(async () => {
      const res = await deleteImageAction(imageId);
      if (res.success) {
        setImages(prev => prev.filter(img => img.id !== imageId));
      } else {
        alert(res.error || 'Resim silinemedi.');
      }
    });
  };

  // Görsel Düzenleme Formu Gönderimi
  const handleEditImageSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingImage) return;

    const formData = new FormData(e.currentTarget);
    
    startTransition(async () => {
      const res = await updateImageAction(editingImage.id, null, formData);
      if (res.success) {
        const updatedTitle = formData.get('title') as string;
        const updatedDesc = formData.get('description') as string;
        const updatedStatus = formData.get('status') as 'approved' | 'pending';

        setImages(prev => prev.map(img => 
          img.id === editingImage.id 
            ? { ...img, title: updatedTitle, description: updatedDesc, status: updatedStatus }
            : img
        ));
        setEditingImage(null);
      } else {
        alert(res.error || 'Güncelleme başarısız oldu.');
      }
    });
  };

  // Reklam Silme
  const handleDeleteAd = async (adId: string) => {
    if (!confirm('Bu reklamı kaldırmak istediğinize emin misiniz?')) return;

    startTransition(async () => {
      const res = await deleteAdAction(adId);
      if (res.success) {
        setAds(prev => prev.filter(ad => ad.id !== adId));
      } else {
        alert(res.error || 'Reklam silinemedi.');
      }
    });
  };

  // Reklam Aktif/Pasif Durumu Değiştirme
  const handleToggleAdStatus = async (adId: string) => {
    const ad = ads.find(a => a.id === adId);
    if (!ad) return;

    const newStatus = ad.status === 'active' ? 'inactive' : 'active';
    
    startTransition(async () => {
      const formData = new FormData();
      formData.append('title', ad.title);
      formData.append('imageUrl', ad.imageUrl);
      formData.append('targetUrl', ad.targetUrl);
      formData.append('location', ad.location);
      formData.append('status', newStatus);

      const res = await updateAdAction(adId, formData);
      if (res.success) {
        setAds(prev => prev.map(a => a.id === adId ? { ...a, status: newStatus } : a));
      } else {
        alert(res.error || 'Reklam güncellenemedi.');
      }
    });
  };

  // Yeni Reklam Ekleme
  const handleAddAdSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    const form = e.currentTarget;
    const formData = new FormData(form);

    startTransition(async () => {
      const res = await createAdAction(formData);
      if (res.success && res.ad) {
        setAds(prev => [...prev, res.ad]);
        form.reset();
      } else {
        setFormError(res.error || 'Reklam oluşturulurken bir hata oluştu.');
      }
    });
  };

  // Kullanıcı Yetkisi Değiştirme (Üye <=> Yönetici)
  const handleToggleUserRole = async (userId: string) => {
    startTransition(async () => {
      const res = await toggleUserRoleAction(userId);
      if (res.success) {
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: res.newRole } : u));
      } else {
        alert(res.error || 'Kullanıcı yetkisi değiştirilemedi.');
      }
    });
  };

  // Sistem Ayarları Kaydı
  const handleSettingsSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSettingsSuccess(false);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await updateSettingsAction(null, formData);
      if (res.success) {
        const siteName = formData.get('siteName') as string;
        const maxUploadSizeMb = parseInt(formData.get('maxUploadSizeMb') as string);
        const registrationEnabled = formData.get('registrationEnabled') === 'on';
        
        setSiteSettings({ siteName, maxUploadSizeMb, registrationEnabled });
        setSettingsSuccess(true);
        setTimeout(() => setSettingsSuccess(false), 3000);
      } else {
        alert(res.error || 'Ayarlar kaydedilemedi.');
      }
    });
  };

  return (
    <div className={styles.adminContainer}>
      <h1 className={styles.title}>Yönetici Paneli</h1>

      {/* Sekmeler (Tab Menu) */}
      <div className={styles.tabs}>
        <button 
          className={`${styles.tabBtn} ${activeTab === 'overview' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          <BarChart3 size={18} />
          Genel Durum
        </button>
        <button 
          className={`${styles.tabBtn} ${activeTab === 'images' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('images')}
        >
          <ImageIcon size={18} />
          Resimleri Yönet ({totalImages})
        </button>
        <button 
          className={`${styles.tabBtn} ${activeTab === 'ads' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('ads')}
        >
          <Megaphone size={18} />
          Reklamları Yönet ({ads.length})
        </button>
        <button 
          className={`${styles.tabBtn} ${activeTab === 'users' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('users')}
        >
          <Users size={18} />
          Kullanıcılar ({totalUsers})
        </button>
        <button 
          className={`${styles.tabBtn} ${activeTab === 'analytics' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('analytics')}
        >
          <ArrowUpRight size={18} />
          Analitik Raporlar
        </button>
        <button 
          className={`${styles.tabBtn} ${activeTab === 'settings' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('settings')}
        >
          <Settings size={18} />
          Sistem Ayarları
        </button>
        <button 
          className={`${styles.tabBtn} ${activeTab === 'designer' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('designer')}
        >
          <Sparkles size={18} style={{ color: 'var(--color-latte)' }} />
          Reklam Tasarımcısı
        </button>
      </div>

      {/* TAB 1: GENEL DURUM */}
      {activeTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className={styles.statsGrid}>
            <div className={`${styles.statCard} glass-panel`}>
              <div className={styles.statIconWrapper}>
                <ImageIcon size={24} />
              </div>
              <div className={styles.statInfo}>
                <span className={styles.statLabel}>Toplam Görsel</span>
                <span className={styles.statVal}>{totalImages}</span>
              </div>
            </div>

            <div className={`${styles.statCard} glass-panel`}>
              <div className={styles.statIconWrapper}>
                <Users size={24} />
              </div>
              <div className={styles.statInfo}>
                <span className={styles.statLabel}>Kayıtlı Üye</span>
                <span className={styles.statVal}>{totalUsers}</span>
              </div>
            </div>

            <div className={`${styles.statCard} glass-panel`}>
              <div className={styles.statIconWrapper}>
                <Megaphone size={24} />
              </div>
              <div className={styles.statInfo}>
                <span className={styles.statLabel}>Reklam Gösterimi</span>
                <span className={styles.statVal}>{totalAdImpressions}</span>
              </div>
            </div>

            <div className={`${styles.statCard} glass-panel`}>
              <div className={styles.statIconWrapper}>
                <ArrowUpRight size={24} />
              </div>
              <div className={styles.statInfo}>
                <span className={styles.statLabel}>Tıklama Oranı (CTR)</span>
                <span className={styles.statVal}>{totalAdClicks} <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--color-muted)' }}>({globalAdCTR}%)</span></span>
              </div>
            </div>
          </div>
          
          <div className="glass-panel" style={{ padding: '24px', borderRadius: '16px' }}>
            <h3 className="font-serif" style={{ marginBottom: '12px' }}>Gelişmiş Panel Modülü</h3>
            <p style={{ fontSize: '0.9rem', lineHeight: '1.6', color: 'var(--color-muted)' }}>
              Hoş geldiniz. Bu panel üzerinden LatteShare uygulamasının tüm dinamik yapısını yönetebilirsiniz. 
              Görselleri düzenlemek için **Resimleri Yönet** sekmesini kullanın, reklam yerleşimlerinin detaylı tıklama analizleri için **Analitik Raporlar** sekmesini ziyaret edin ya da sitenin ismini ve dosya yükleme sınırlarını ayarlamak için **Sistem Ayarları** panelini açın.
            </p>
          </div>
        </div>
      )}

      {/* TAB 2: RESİMLERİ YÖNET */}
      {activeTab === 'images' && (
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Görsel</th>
                <th>Açıklama</th>
                <th>Yükleyen</th>
                <th>Durum</th>
                <th>İstatistikler</th>
                <th>İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {images.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: 'var(--color-muted)', padding: '24px' }}>
                    Sistemde yüklü görsel bulunmuyor.
                  </td>
                </tr>
              ) : (
                images.map(image => (
                  <tr key={image.id}>
                    <td>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={image.url} alt={image.description || 'Görsel'} className={styles.thumbImg} />
                    </td>
                    <td style={{ fontWeight: 600, maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {image.description || 'Açıklama yok'}
                    </td>
                    <td>@{image.uploadedByUsername}</td>
                    <td>
                      <span className={`${styles.badge} ${image.status === 'approved' ? styles.badgeActive : styles.badgeInactive}`} style={{ textTransform: 'capitalize' }}>
                        {image.status === 'approved' ? 'Yayında' : 'Beklemede'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '12px', color: 'var(--color-muted)' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Eye size={14} /> {image.views || 0}</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><ThumbsUp size={14} /> {image.likes || 0}</span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button 
                          onClick={() => setEditingImage(image)}
                          className="btn btn-secondary"
                          style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                        >
                          <Edit2 size={14} />
                          Düzenle
                        </button>
                        <button 
                          onClick={() => handleDeleteImage(image.id)}
                          disabled={isPending}
                          className="btn"
                          style={{ padding: '6px 12px', fontSize: '0.8rem', backgroundColor: 'rgba(163,0,0,0.08)', color: '#a30000', border: 'none' }}
                        >
                          <Trash2 size={14} />
                          Sil
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: REKLAMLARI YÖNET */}
      {activeTab === 'ads' && (
        <div>
          {/* Yeni Reklam Formu */}
          <div className={`${styles.adFormCard} glass-panel`}>
            <h3 className="font-serif" style={{ marginBottom: '12px' }}>Reklam Alanı Yönetimi</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--color-muted)', marginBottom: '16px' }}>
              İster hazır bir görsel banner yükleyin, isterseniz sistem içi degrade renk şablonları ile kendi reklamınızı oluşturun.
            </p>
            
            <form onSubmit={handleAddAdSubmit} className={styles.adForm}>
              {formError && (
                <div className={styles.errorBox} style={{ marginBottom: '16px' }}>
                  <span>{formError}</span>
                </div>
              )}

              {/* Tasarım Modu Toggle */}
              <div className={styles.formGroup} style={{ flexDirection: 'row', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <input 
                  type="checkbox" 
                  id="isDesigned" 
                  name="isDesigned" 
                  checked={customAdEnabled}
                  onChange={(e) => setCustomAdEnabled(e.target.checked)}
                  style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                />
                <label htmlFor="isDesigned" style={{ fontSize: '0.88rem', fontWeight: 600, cursor: 'pointer' }}>
                  Özel Reklam Tasarla (HTML / Degrade Renkler)
                </label>
              </div>

              <div className={styles.adFormGrid}>
                {/* Her İki Modda da Ortak Alanlar */}
                <div className={styles.formGroup}>
                  <label htmlFor="title" className={styles.label}>Reklam Başlığı / Slogan</label>
                  <input type="text" id="title" name="title" required className={styles.input} placeholder={customAdEnabled ? "Orn: Latte Fincanlarında %20 Fırsat" : "Orn: Kahve Makinesinde Dev Kampanya"} maxLength={50} />
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="targetUrl" className={styles.label}>Tıklama Hedefi (Link URL)</label>
                  <input type="url" id="targetUrl" name="targetUrl" required className={styles.input} placeholder="https://example.com/kampanya" />
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="location" className={styles.label}>Reklam Konumu</label>
                  <select id="location" name="location" className={styles.select}>
                    <option value="header">Üst Yatay (Header Banner - 728x90)</option>
                    <option value="sidebar">Dikey Yan (Sidebar Card - 300x250)</option>
                    <option value="footer">Alt Yatay (Footer Banner - 728x90)</option>
                    <option value="grid">Akış İçi Kart (Gallery Feed - 300x350)</option>
                  </select>
                </div>

                {/* 1. Mod: Standart Görsel Reklam */}
                {!customAdEnabled && (
                  <div className={styles.formGroup}>
                    <label htmlFor="imageUrl" className={styles.label}>Görsel Adresi (URL)</label>
                    <input type="url" id="imageUrl" name="imageUrl" required={!customAdEnabled} className={styles.input} placeholder="https://images.unsplash.com/..." />
                  </div>
                )}

                {/* 2. Mod: Özel Degrade Tasarım Reklam */}
                {customAdEnabled && (
                  <>
                    <div className={styles.formGroup}>
                      <label htmlFor="backgroundColor" className={styles.label}>Arka Plan Teması</label>
                      <select id="backgroundColor" name="backgroundColor" className={styles.select}>
                        <option value="espresso">Espresso (Koyu Çikolata)</option>
                        <option value="mocha">Mocha (Orta Kahve)</option>
                        <option value="latte">Latte (Yumuşak Krem)</option>
                        <option value="caramel">Caramel (Sıcak Altın)</option>
                      </select>
                    </div>

                    <div className={styles.formGroup}>
                      <label htmlFor="description" className={styles.label}>Slogan Altı Açıklama</label>
                      <input type="text" id="description" name="description" className={styles.input} placeholder="Fırsat detaylarını kısaca yazın..." maxLength={100} />
                    </div>

                    <div className={styles.formGroup}>
                      <label htmlFor="buttonText" className={styles.label}>Buton Metni</label>
                      <input type="text" id="buttonText" name="buttonText" required={customAdEnabled} className={styles.input} placeholder="Orn: İncele, Satın Al" defaultValue="Keşfet" maxLength={15} />
                    </div>
                  </>
                )}

                <button type="submit" disabled={isPending} className="btn btn-primary" style={{ height: '42px', padding: '0 24px', gridColumn: customAdEnabled ? '1 / -1' : undefined, marginTop: '8px' }}>
                  {isPending ? (
                    <>
                      <Loader2 className="animate-spin" size={16} />
                      <span>Kaydediliyor...</span>
                    </>
                  ) : (
                    <>
                      <Plus size={16} />
                      <span>Reklamı Yayınla</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Reklam Listesi */}
          <div className={styles.tableContainer}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Görsel</th>
                  <th>Başlık</th>
                  <th>Yerleşim</th>
                  <th>Gösterim</th>
                  <th>Tıklanma</th>
                  <th>CTR (Tıklama Oranı)</th>
                  <th>Durum</th>
                  <th>İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {ads.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', color: 'var(--color-muted)', padding: '24px' }}>
                      Sistemde kayıtlı reklam bulunmuyor.
                    </td>
                  </tr>
                ) : (
                  ads.map(ad => {
                    const ctr = ad.impressions > 0 ? ((ad.clicks / ad.impressions) * 100).toFixed(2) : '0.00';
                    const isHeaderOrFooter = ad.location === 'header' || ad.location === 'footer';
                    
                    return (
                      <tr key={ad.id}>
                        <td>
                          {ad.isDesigned ? (
                            <div 
                              style={{ 
                                width: isHeaderOrFooter ? '100px' : '50px', 
                                height: '40px', 
                                borderRadius: '6px', 
                                border: '1px solid var(--border-color)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '0.6rem',
                                fontWeight: 700,
                                color: ad.backgroundColor === 'latte' || ad.backgroundColor === 'caramel' ? 'var(--color-dark-roast)' : '#fff',
                                textTransform: 'uppercase',
                                padding: '2px',
                                textAlign: 'center'
                              }}
                              className={
                                ad.backgroundColor === 'espresso' ? styles.bgEspresso : 
                                ad.backgroundColor === 'mocha' ? styles.bgMocha : 
                                ad.backgroundColor === 'latte' ? styles.bgLatte : 
                                ad.backgroundColor === 'caramel' ? styles.bgCaramel : 
                                styles.bgMocha
                              }
                            >
                              Tasarım
                            </div>
                          ) : (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={ad.imageUrl} alt={ad.title} className={styles.thumbImg} style={{ width: isHeaderOrFooter ? '100px' : '50px', height: '40px' }} />
                          )}
                        </td>
                        <td style={{ fontWeight: 600 }}>{ad.title}</td>
                        <td style={{ textTransform: 'uppercase', fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-latte)' }}>{ad.location}</td>
                        <td>{ad.impressions || 0}</td>
                        <td>{ad.clicks || 0}</td>
                        <td style={{ fontWeight: 700 }}>{ctr}%</td>
                        <td>
                          <span className={`${styles.badge} ${ad.status === 'active' ? styles.badgeActive : styles.badgeInactive}`}>
                            {ad.status === 'active' ? 'Aktif' : 'Pasif'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button 
                              onClick={() => handleToggleAdStatus(ad.id)}
                              disabled={isPending}
                              className="btn btn-secondary"
                              style={{ padding: '6px 10px', fontSize: '0.75rem' }}
                            >
                              <Power size={12} />
                              Aç/Kapat
                            </button>
                            <button 
                              onClick={() => handleDeleteAd(ad.id)}
                              disabled={isPending}
                              className="btn"
                              style={{ padding: '6px 10px', fontSize: '0.75rem', backgroundColor: 'rgba(163,0,0,0.08)', color: '#a30000', border: 'none' }}
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: KULLANICILAR */}
      {activeTab === 'users' && (
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>ID</th>
                <th>Kullanıcı Adı</th>
                <th>Rol</th>
                <th>Kayıt Tarihi</th>
                <th>İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {users.map(user => (
                <tr key={user.id}>
                  <td><code>{user.id}</code></td>
                  <td style={{ fontWeight: 600 }}>@{user.username}</td>
                  <td>
                    <span className={`${styles.badge} ${user.role === 'admin' ? styles.badgeActive : styles.badgeInactive}`} style={{ backgroundColor: user.role === 'admin' ? 'rgba(184, 134, 11, 0.1)' : 'rgba(78, 54, 41, 0.1)', color: user.role === 'admin' ? 'var(--color-latte)' : 'var(--color-muted)' }}>
                      {user.role === 'admin' ? 'Yönetici' : 'Üye'}
                    </span>
                  </td>
                  <td>{new Date(user.createdAt).toLocaleDateString('tr-TR')}</td>
                  <td>
                    <button 
                      onClick={() => handleToggleUserRole(user.id)}
                      disabled={isPending}
                      className="btn btn-secondary"
                      style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                    >
                      Yetki Değiştir
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 5: ANALİTİK RAPORLAR (YENİ) */}
      {activeTab === 'analytics' && (
        <div className={styles.analyticsGrid}>
          {/* Sol Kolon: Reklam Performans Grafiği */}
          <div className="glass-panel" style={{ padding: '24px', borderRadius: '16px' }}>
            <h3 className="font-serif" style={{ marginBottom: '8px' }}>Reklam Konumları CTR Karşılaştırması</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--color-muted)' }}>Reklam alanlarının tıklama oranlarının (CTR) performans kırılımı.</p>
            
            <div className={styles.barChart}>
              {['header', 'sidebar', 'footer', 'grid'].map(loc => {
                const locAds = ads.filter(a => a.location === loc);
                const imps = locAds.reduce((sum, a) => sum + a.impressions, 0);
                const clicks = locAds.reduce((sum, a) => sum + a.clicks, 0);
                const ctr = imps > 0 ? (clicks / imps) * 100 : 0;
                
                // Grafik genişliği için oranlama (Maksimum %15 CTR'a göre)
                const fillWidth = Math.min((ctr / 15) * 100, 100);

                return (
                  <div key={loc} className={styles.chartRow}>
                    <div className={styles.chartLabel}>
                      <span style={{ textTransform: 'uppercase', fontSize: '0.75rem', fontWeight: 700 }}>
                        {loc === 'header' ? 'Üst Yatay (Header)' : loc === 'sidebar' ? 'Dikey Yan (Sidebar)' : loc === 'footer' ? 'Alt Yatay (Footer)' : 'Akış İçi Kart (Grid)'}
                      </span>
                      <span>{ctr.toFixed(2)}% <span style={{ fontSize: '0.75rem', color: 'var(--color-muted)', fontWeight: 500 }}>({clicks} tık / {imps} gös)</span></span>
                    </div>
                    <div className={styles.chartTrack}>
                      <div className={styles.chartFill} style={{ width: `${imps > 0 ? fillWidth : 0}%` }}></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Sağ Kolon: Popüler Resimler */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div className="glass-panel" style={{ padding: '24px', borderRadius: '16px' }}>
              <h3 className="font-serif" style={{ marginBottom: '16px' }}>En Çok İzlenen 3 Görsel</h3>
              <ul className={styles.statList}>
                {[...images].sort((a,b) => b.views - a.views).slice(0, 3).map(img => (
                  <li key={img.id} className={styles.statItem}>
                    <span style={{ fontWeight: 600, maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {img.description || 'Görsel ' + img.id}
                    </span>
                    <span className={styles.statValue} style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.85rem' }}>
                      <Eye size={12} /> {img.views}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="glass-panel" style={{ padding: '24px', borderRadius: '16px' }}>
              <h3 className="font-serif" style={{ marginBottom: '16px' }}>En Çok Beğenilen 3 Görsel</h3>
              <ul className={styles.statList}>
                {[...images].sort((a,b) => b.likes - a.likes).slice(0, 3).map(img => (
                  <li key={img.id} className={styles.statItem}>
                    <span style={{ fontWeight: 600, maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {img.description || 'Görsel ' + img.id}
                    </span>
                    <span className={styles.statValue} style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.85rem', color: '#e63946' }}>
                      <ThumbsUp size={12} /> {img.likes}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: SİSTEM AYARLARI (YENİ) */}
      {activeTab === 'settings' && (
        <div className="glass-panel" style={{ padding: '32px', borderRadius: '24px', maxWidth: '600px' }}>
          <h2 className="font-serif" style={{ marginBottom: '8px' }}>Genel Sistem Ayarları</h2>
          <p style={{ fontSize: '0.88rem', color: 'var(--color-muted)', marginBottom: '24px' }}>
            LatteShare platformunun genel çalışma dinamiklerini ve kısıtlamalarını yapılandırın.
          </p>

          <form onSubmit={handleSettingsSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {settingsSuccess && (
              <div style={{ backgroundColor: 'rgba(40, 167, 69, 0.1)', border: '1px solid rgba(40, 167, 69, 0.2)', color: '#28a745', padding: '12px', borderRadius: '8px', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CheckCircle size={18} />
                <span>Sistem ayarları başarıyla güncellendi!</span>
              </div>
            )}

            <div className={styles.formGroup}>
              <label htmlFor="siteName" className={styles.label}>Platform İsmi (Site Name)</label>
              <input 
                type="text" 
                id="siteName" 
                name="siteName" 
                required 
                className={styles.input} 
                defaultValue={siteSettings.siteName} 
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="maxUploadSizeMb" className={styles.label}>Maksimum Dosya Boyutu (MB)</label>
              <select id="maxUploadSizeMb" name="maxUploadSizeMb" className={styles.select} defaultValue={siteSettings.maxUploadSizeMb}>
                <option value="2">2 MB</option>
                <option value="5">5 MB (Varsayılan)</option>
                <option value="10">10 MB</option>
                <option value="20">20 MB</option>
              </select>
            </div>

            <div className={styles.formGroup} style={{ flexDirection: 'row', alignItems: 'center', gap: '10px', padding: '8px 0' }}>
              <input 
                type="checkbox" 
                id="registrationEnabled" 
                name="registrationEnabled" 
                defaultChecked={siteSettings.registrationEnabled}
                style={{ width: '18px', height: '18px', cursor: 'pointer' }}
              />
              <label htmlFor="registrationEnabled" style={{ fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                {siteSettings.registrationEnabled ? <Unlock size={14} style={{ color: '#28a745' }} /> : <Lock size={14} style={{ color: '#dc3545' }} />}
                Yeni Kullanıcı Kayıtlarına İzin Ver
              </label>
            </div>

            <button 
              type="submit" 
              disabled={isPending} 
              className="btn btn-accent" 
              style={{ width: '100%', marginTop: '12px', justifyContent: 'center' }}
            >
              {isPending ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  <span>Kaydediliyor...</span>
                </>
              ) : (
                'Ayarları Kaydet ve Uygula'
              )}
            </button>
          </form>
        </div>
      )}

      {/* TAB 7: REKLAM TASARIMCISI (CANVA EDITOR) */}
      {activeTab === 'designer' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <h2 className="font-serif" style={{ fontSize: '1.8rem' }}>Canva Reklam Tasarımcısı</h2>
            <p style={{ fontSize: '0.88rem', color: 'var(--color-muted)', marginTop: '-8px' }}>
              Metinleri, buton renklerini ve arka plan geçişlerini canlı olarak tasarlayın, sitede anında yayınlayın.
            </p>
          </div>
          <AdCanvasDesigner 
            onAdCreated={(newAd) => {
              setAds(prev => [...prev, newAd]);
            }}
          />
        </div>
      )}

      {/* --- GÖRSEL DÜZENLEME MODALI (POPUP) --- */}
      {editingImage && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Görsel Detaylarını Düzenle</h3>
              <button 
                className={styles.modalCloseBtn}
                onClick={() => setEditingImage(null)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleEditImageSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img 
                  src={editingImage.url} 
                  alt={editingImage.title} 
                  style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--border-color)' }}
                />
              </div>

              <input type="hidden" name="title" defaultValue={editingImage.title} />

              <div className={styles.formGroup}>
                <label htmlFor="edit-description" className={styles.label}>Açıklama</label>
                <textarea 
                  id="edit-description" 
                  name="description" 
                  className={styles.input} 
                  style={{ minHeight: '80px', resize: 'vertical' }}
                  defaultValue={editingImage.description}
                  maxLength={300}
                />
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="edit-status" className={styles.label}>Yayında Olma Durumu</label>
                <select 
                  id="edit-status" 
                  name="status" 
                  className={styles.select}
                  defaultValue={editingImage.status}
                >
                  <option value="approved">Yayında (Approved)</option>
                  <option value="pending">Beklemede (Pending)</option>
                </select>
              </div>

              <div className={styles.modalFooter}>
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setEditingImage(null)}
                  disabled={isPending}
                >
                  Vazgeç
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={isPending}
                >
                  {isPending ? (
                    <>
                      <Loader2 className="animate-spin" size={16} />
                      <span>Kaydediliyor...</span>
                    </>
                  ) : (
                    'Değişiklikleri Kaydet'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
