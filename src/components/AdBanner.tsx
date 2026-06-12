import React from 'react';
import Link from 'next/link';
import { readDb } from '@/lib/db';
import { ExternalLink, HelpCircle } from 'lucide-react';
import AdImpressionTracker from './AdImpressionTracker';
import styles from './AdBanner.module.css';

interface AdBannerProps {
  location: 'header' | 'sidebar' | 'footer' | 'grid';
}

export default function AdBanner({ location }: AdBannerProps) {
  const db = readDb();
  
  // Belirtilen konumdaki aktif reklamı bul
  let activeAd = db.ads.find(ad => ad.location === location && ad.status === 'active');

  // Akış içi reklam yoksa ama sidebar reklamı aktifse, yedek olarak kullan
  if (!activeAd && location === 'grid') {
    activeAd = db.ads.find(ad => ad.location === 'sidebar' && ad.status === 'active');
  }

  // --- REKLAM BULUNAMADI DURUMU (ŞIK FALLBACK) ---
  if (!activeAd) {
    if (location === 'grid') {
      return (
        <Link href="/admin" className={styles.gridCardAd} style={{ minHeight: '320px' }}>
          <div className={styles.gridCardContent} style={{ justifyContent: 'center', alignItems: 'center', textAlign: 'center', height: '100%' }}>
            <span className={styles.gridCardTag}>Tanıtım Alanı</span>
            <HelpCircle size={40} style={{ color: 'var(--color-latte)', margin: '16px 0' }} />
            <h3 className={styles.gridCardTitle}>Burada Reklamınız Yer Alabilir</h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--color-cream)', opacity: 0.8, marginTop: '8px' }}>
              Kahve topluluğumuza doğrudan ulaşmak için hemen reklam alanı oluşturun.
            </p>
            <div className={styles.gridCardFooter} style={{ border: 'none', marginTop: '16px' }}>
              <span className={styles.gridCardLinkText}>
                Reklam Ver <ExternalLink size={12} />
              </span>
            </div>
          </div>
        </Link>
      );
    }

    const isSidebar = location === 'sidebar';
    return (
      <Link 
        href="/admin" 
        className={`${styles.adContainer} ${isSidebar ? styles.sidebarAd : styles.headerAd} ${styles.fallbackContainer}`}
      >
        <div style={{ padding: '12px' }}>
          <span className={styles.adBadge}>Sponsorluk</span>
          <p style={{ fontWeight: 700, color: 'var(--color-dark-roast)', fontSize: '0.92rem' }}>
            LatteShare Topluluğuna Ulaşın ☕
          </p>
          <p style={{ fontSize: '0.78rem', color: 'var(--color-muted)', marginTop: '4px' }}>
            Bu konuma reklam yerleştirmek için Yönetici Paneli'ni ziyaret edin.
          </p>
        </div>
      </Link>
    );
  }

  // Tıklama yönlendirme bağlantısı
  const clickRedirectUrl = `/api/ad-click?id=${activeAd.id}&url=${encodeURIComponent(activeAd.targetUrl)}`;

  // Arka plan rengi belirleme (Varsayılan hazır şablonlar için)
  const getBgClass = (colorName?: string) => {
    switch (colorName) {
      case 'espresso': return styles.bgEspresso;
      case 'mocha': return styles.bgMocha;
      case 'latte': return styles.bgLatte;
      case 'caramel': return styles.bgCaramel;
      default: return styles.bgMocha;
    }
  };

  const isSidebarOrGrid = location === 'sidebar' || location === 'grid';
  const locationClass = 
    location === 'header' 
      ? styles.headerAd 
      : location === 'sidebar' 
      ? styles.sidebarAd 
      : location === 'footer' 
      ? styles.footerAd
      : styles.gridCardAd;

  // Hex to RGB parser utility helper
  const hexToRgb = (hex: string): string => {
    const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
    const fullHex = hex.replace(shorthandRegex, (m, r, g, b) => r + r + g + g + b + b);
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(fullHex);
    return result 
      ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`
      : '0, 0, 0';
  };

  // ==========================================================
  // 1. ÖZEL TASARLANMIŞ REKLAM MODU (HTML/CSS & Canva Config)
  // ==========================================================
  if (activeAd.isDesigned) {
    const config = activeAd.designConfig;

    if (config) {
      // Background Image + Gradient Overlay logic
      const appliedBg = config.bgImageUrl
        ? (config.bgMiddleEnabled
            ? `linear-gradient(${config.gradientAngle || 135}deg, rgba(${hexToRgb(config.bgStart || '#2c160e')}, ${(config.overlayOpacity !== undefined ? config.overlayOpacity : 70) / 100}) 0%, rgba(${hexToRgb(config.bgMiddle || '#3d251e')}, ${(config.overlayOpacity !== undefined ? config.overlayOpacity : 70) / 100}) 50%, rgba(${hexToRgb(config.bgEnd || '#4e3629')}, ${(config.overlayOpacity !== undefined ? config.overlayOpacity : 70) / 100}) 100%), url(${config.bgImageUrl}) center/cover no-repeat`
            : `linear-gradient(${config.gradientAngle || 135}deg, rgba(${hexToRgb(config.bgStart || '#2c160e')}, ${(config.overlayOpacity !== undefined ? config.overlayOpacity : 70) / 100}) 0%, rgba(${hexToRgb(config.bgEnd || '#4e3629')}, ${(config.overlayOpacity !== undefined ? config.overlayOpacity : 70) / 100}) 100%), url(${config.bgImageUrl}) center/cover no-repeat`)
        : config.bgColor;

      if (isSidebarOrGrid) {
        // Dikey Yerleşim (Sidebar ve Akış İçi Grid Kartı)
        return (
          <a 
            href={clickRedirectUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.adContainer} ${locationClass}`}
            style={{ 
              background: appliedBg, 
              color: config.textColor, 
              padding: `${config.padding}px`, 
              textAlign: config.textAlign,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              alignItems: config.textAlign === 'center' ? 'center' : (config.textAlign === 'right' ? 'flex-end' : 'flex-start'),
              height: location === 'grid' ? '100%' : undefined,
              
              // Tipografi Ailesi
              fontFamily: config.fontFamily || 'var(--font-sans), sans-serif',

              // Kenarlıklar
              borderColor: config.borderColor || 'rgba(200, 157, 124, 0.35)',
              borderWidth: config.borderWidth !== undefined ? `${config.borderWidth}px` : '1px',
              borderStyle: config.borderStyle || 'solid',
              borderRadius: config.borderRadius !== undefined ? `${config.borderRadius}px` : 'var(--radius-md)',

              // Gölgeler
              boxShadow: config.shadowBlur !== undefined 
                ? `${config.shadowOffsetX || 0}px ${config.shadowOffsetY || 8}px ${config.shadowBlur}px ${config.shadowSpread || 0}px ${config.shadowColor || 'rgba(0,0,0,0.15)'}`
                : 'var(--shadow-md)',
              
              // CSS Variables (Hover Efektleri İçin)
              ['--card-hover-scale' as any]: config.hoverScaleEnabled ? (config.hoverScaleFactor || 1.03).toString() : '1',
              ['--btn-hover-bg' as any]: config.btnHoverBgColor || '#ede0d4',
              ['--btn-hover-color' as any]: config.btnHoverTextColor || '#2c160e'
            } as React.CSSProperties}
          >
            <AdImpressionTracker adId={activeAd.id} />
            {/* Rozet */}
            {((config.badgeShow === undefined) || config.badgeShow) && (
              <span 
                className={styles.adBadge}
                style={{
                  backgroundColor: config.badgeBgColor || 'rgba(0, 0, 0, 0.2)',
                  color: config.badgeTextColor || '#ede0d4',
                  fontSize: config.badgeFontSize !== undefined ? `${config.badgeFontSize}px` : '0.65rem',
                  borderRadius: config.badgeBorderRadius !== undefined ? `${config.badgeBorderRadius}px` : '4px',
                  alignSelf: config.textAlign === 'center' ? 'center' : (config.textAlign === 'right' ? 'flex-end' : 'flex-start'),
                  position: 'relative',
                  top: 0,
                  left: 0,
                  marginBottom: '10px',
                  display: 'inline-flex'
                }}
              >
                {config.badgeText || 'Sponsorlu'}
              </span>
            )}

            <div className={styles.designedSidebarWrapper} style={{ padding: 0, height: '100%', width: '100%', alignItems: config.textAlign === 'center' ? 'center' : (config.textAlign === 'right' ? 'flex-end' : 'flex-start') }}>
              <h3 
                className={styles.adTitle} 
                style={{ 
                  fontSize: `${config.fontSizeTitle}px`, 
                  color: config.titleColor || config.textColor, 
                  marginTop: '4px', 
                  marginBottom: '8px',
                  fontWeight: config.fontWeightTitle || '700',
                  fontStyle: config.fontStyleTitle || 'normal',
                  textTransform: config.textTransformTitle || 'none',
                  letterSpacing: config.letterSpacingTitle !== undefined ? `${config.letterSpacingTitle}px` : 'normal',
                  lineHeight: config.lineHeightTitle || 1.25,
                  textShadow: config.textShadowBlur !== undefined && config.textShadowBlur > 0
                    ? `0 ${Math.min(config.textShadowBlur/2, 4)}px ${config.textShadowBlur}px ${config.textShadowColor || 'rgba(0,0,0,0.3)'}`
                    : 'none'
                }}
              >
                {activeAd.title}
              </h3>
              <p 
                className={styles.designedDesc} 
                style={{ 
                  fontSize: `${config.fontSizeDesc}px`, 
                  color: config.descColor || config.textColor, 
                  opacity: 0.9,
                  fontWeight: config.fontWeightDesc || '400',
                  fontStyle: config.fontStyleDesc || 'normal',
                  textTransform: config.textTransformDesc || 'none',
                  letterSpacing: config.letterSpacingDesc !== undefined ? `${config.letterSpacingDesc}px` : 'normal',
                  lineHeight: config.lineHeightDesc || 1.4,
                  textAlign: config.textAlign
                }}
              >
                {config.descText}
              </p>
              
              <button 
                type="button" 
                className={styles.designedAdBtn}
                style={{
                  backgroundColor: config.btnBgColor,
                  color: config.btnTextColor,
                  borderRadius: `${config.btnBorderRadius}px`,
                  marginTop: 'auto',
                  padding: '10px 18px',
                  width: config.btnWidthType === 'full' ? '100%' : 'auto',
                  borderStyle: config.btnBorderWidth && config.btnBorderWidth > 0 ? (config.btnBorderStyle || 'solid') : 'none',
                  borderWidth: config.btnBorderWidth !== undefined ? `${config.btnBorderWidth}px` : '0px',
                  borderColor: config.btnBorderColor || config.btnBgColor,
                  alignSelf: config.textAlign === 'center' ? 'center' : (config.textAlign === 'right' ? 'flex-end' : 'flex-start')
                }}
              >
                {config.btnText} <ExternalLink size={12} />
              </button>
            </div>
          </a>
        );
      } else {
        // Yatay Yerleşim (Header ve Footer Banner)
        return (
          <a 
            href={clickRedirectUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.adContainer} ${locationClass}`}
            style={{ 
              background: appliedBg, 
              color: config.textColor, 
              padding: `${config.padding}px`, 
              textAlign: config.textAlign,
              
              // Tipografi Ailesi
              fontFamily: config.fontFamily || 'var(--font-sans), sans-serif',

              // Kenarlıklar
              borderColor: config.borderColor || 'rgba(200, 157, 124, 0.3)',
              borderWidth: config.borderWidth !== undefined ? `${config.borderWidth}px` : '1px',
              borderStyle: config.borderStyle || 'solid',
              borderRadius: config.borderRadius !== undefined ? `${config.borderRadius}px` : 'var(--radius-md)',

              // Gölgeler
              boxShadow: config.shadowBlur !== undefined 
                ? `${config.shadowOffsetX || 0}px ${config.shadowOffsetY || 8}px ${config.shadowBlur}px ${config.shadowSpread || 0}px ${config.shadowColor || 'rgba(0,0,0,0.15)'}`
                : 'var(--shadow-md)',

              // CSS Variables (Hover Efektleri İçin)
              ['--card-hover-scale' as any]: config.hoverScaleEnabled ? (config.hoverScaleFactor || 1.03).toString() : '1',
              ['--btn-hover-bg' as any]: config.btnHoverBgColor || '#ede0d4',
              ['--btn-hover-color' as any]: config.btnHoverTextColor || '#2c160e'
            } as React.CSSProperties}
          >
            <AdImpressionTracker adId={activeAd.id} />
            {/* Rozet */}
            {((config.badgeShow === undefined) || config.badgeShow) && (
              <span 
                className={styles.adBadge}
                style={{
                  backgroundColor: config.badgeBgColor || 'rgba(0, 0, 0, 0.2)',
                  color: config.badgeTextColor || '#ede0d4',
                  fontSize: config.badgeFontSize !== undefined ? `${config.badgeFontSize}px` : '0.65rem',
                  borderRadius: config.badgeBorderRadius !== undefined ? `${config.badgeBorderRadius}px` : '4px',
                  alignSelf: 'center',
                  position: 'relative',
                  top: 0,
                  left: 0,
                  marginBottom: '0',
                  display: 'inline-flex'
                }}
              >
                {config.badgeText || 'Sponsorlu'}
              </span>
            )}

            <div className={styles.designedWrapper} style={{ padding: 0, justifyContent: 'space-between', alignItems: 'center', marginLeft: config.badgeShow ? '12px' : '0' }}>
              <div className={styles.designedText} style={{ textAlign: config.textAlign }}>
                <h3 
                  className={styles.adTitle} 
                  style={{ 
                    fontSize: `${config.fontSizeTitle}px`, 
                    color: config.titleColor || config.textColor,
                    fontWeight: config.fontWeightTitle || '700',
                    fontStyle: config.fontStyleTitle || 'normal',
                    textTransform: config.textTransformTitle || 'none',
                    letterSpacing: config.letterSpacingTitle !== undefined ? `${config.letterSpacingTitle}px` : 'normal',
                    lineHeight: config.lineHeightTitle || 1.25,
                    textShadow: config.textShadowBlur !== undefined && config.textShadowBlur > 0
                      ? `0 ${Math.min(config.textShadowBlur/2, 4)}px ${config.textShadowBlur}px ${config.textShadowColor || 'rgba(0,0,0,0.3)'}`
                      : 'none'
                  }}
                >
                  {activeAd.title}
                </h3>
                <p 
                  className={styles.designedDesc} 
                  style={{ 
                    fontSize: `${config.fontSizeDesc}px`, 
                    color: config.descColor || config.textColor, 
                    opacity: 0.9, 
                    marginTop: '4px',
                    fontWeight: config.fontWeightDesc || '400',
                    fontStyle: config.fontStyleDesc || 'normal',
                    textTransform: config.textTransformDesc || 'none',
                    letterSpacing: config.letterSpacingDesc !== undefined ? `${config.letterSpacingDesc}px` : 'normal',
                    lineHeight: config.lineHeightDesc || 1.4
                  }}
                >
                  {config.descText}
                </p>
              </div>
              
              <button 
                type="button" 
                className={styles.designedAdBtn}
                style={{
                  backgroundColor: config.btnBgColor,
                  color: config.btnTextColor,
                  borderRadius: `${config.btnBorderRadius}px`,
                  padding: '8px 18px',
                  width: config.btnWidthType === 'full' ? '100%' : 'auto',
                  borderStyle: config.btnBorderWidth && config.btnBorderWidth > 0 ? (config.btnBorderStyle || 'solid') : 'none',
                  borderWidth: config.btnBorderWidth !== undefined ? `${config.btnBorderWidth}px` : '0px',
                  borderColor: config.btnBorderColor || config.btnBgColor,
                  marginLeft: config.textAlign === 'right' ? '0' : '24px',
                  marginRight: config.textAlign === 'right' ? '24px' : '0'
                }}
              >
                {config.btnText} <ExternalLink size={14} />
              </button>
            </div>
          </a>
        );
      }
    } else {
      // Legacy Tasarlanmış Reklamlar için Geri Uyumlu Şablonlar
      const bgClass = getBgClass(activeAd.backgroundColor);

      if (isSidebarOrGrid) {
        return (
          <a 
            href={clickRedirectUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.adContainer} ${locationClass} ${bgClass}`}
            style={{ height: location === 'grid' ? '100%' : undefined }}
          >
            <AdImpressionTracker adId={activeAd.id} />
            <span className={styles.adBadge}>Sponsorlu</span>
            <div className={styles.designedSidebarWrapper}>
              <span style={{ fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', opacity: 0.8 }}>
                Fırsat Kampanyası
              </span>
              <h3 className={styles.adTitle} style={{ fontSize: '1.4rem', fontFamily: 'var(--font-display)', fontWeight: 700, margin: '8px 0' }}>
                {activeAd.title}
              </h3>
              <p className={styles.designedDesc}>
                {activeAd.description || 'Detaylar ve indirimler için tıklayın.'}
              </p>
              <span className={styles.designedBtn}>
                {activeAd.buttonText || 'Keşfet'} <ExternalLink size={12} />
              </span>
            </div>
          </a>
        );
      } else {
        return (
          <a 
            href={clickRedirectUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.adContainer} ${locationClass} ${bgClass}`}
          >
            <AdImpressionTracker adId={activeAd.id} />
            <span className={styles.adBadge}>Sponsorlu</span>
            <div className={styles.designedWrapper}>
              <div className={styles.designedText}>
                <h3 className={styles.adTitle}>{activeAd.title}</h3>
                <p className={styles.designedDesc}>
                  {activeAd.description || 'Detaylar ve indirimli alışveriş için şimdi tıklayın.'}
                </p>
              </div>
              <span className={styles.designedBtn}>
                {activeAd.buttonText || 'Şimdi İncele'} <ExternalLink size={14} />
              </span>
            </div>
          </a>
        );
      }
    }
  }

  // ==========================================
  // 2. STANDART GÖRSEL REKLAM MODU (HAM GÖRSEL)
  // ==========================================
  return (
    <a 
      href={clickRedirectUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`${styles.adContainer} ${locationClass}`}
      style={{ height: location === 'grid' ? '100%' : undefined }}
    >
      <AdImpressionTracker adId={activeAd.id} />
      <span className={styles.adBadge}>Sponsorlu</span>
      <div className={styles.adWrapper}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img 
          src={activeAd.imageUrl} 
          alt={activeAd.title} 
          className={styles.adImage}
          style={{ height: '100%', width: '100%', objectFit: 'cover' }}
        />
      </div>
    </a>
  );
}
