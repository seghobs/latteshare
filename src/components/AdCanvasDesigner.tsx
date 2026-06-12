'use client';

import React, { useState, useTransition } from 'react';
import { createAdAction } from '@/lib/actions';
import { 
  Type, 
  Palette, 
  MousePointerClick, 
  ExternalLink, 
  AlignLeft, 
  AlignCenter, 
  AlignRight, 
  Sparkles,
  Loader2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  Square,
  Layers,
  Award,
  MousePointer,
  Image as ImageIcon
} from 'lucide-react';
import styles from './AdCanvasDesigner.module.css';

interface AdCanvasDesignerProps {
  onAdCreated: (newAd: any) => void;
}

export default function AdCanvasDesigner({ onAdCreated }: AdCanvasDesignerProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // --- KONTROL AKORDEONU (Active Tab) ---
  const [activeAccordion, setActiveAccordion] = useState<string>('layout');
  const toggleAccordion = (section: string) => {
    setActiveAccordion(prev => prev === section ? '' : section);
  };

  // --- HELPER UTILITY FOR HEX TO RGB TRANSFORMATION ---
  const hexToRgb = (hex: string): string => {
    const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
    const fullHex = hex.replace(shorthandRegex, (m, r, g, b) => r + r + g + g + b + b);
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(fullHex);
    return result 
      ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`
      : '0, 0, 0';
  };

  // --- CANVA TASARIM DURUMLARI (States) ---
  
  // 1. Şablon Boyutu & Temel Bilgiler
  const [location, setLocation] = useState<'header' | 'sidebar' | 'footer' | 'grid'>('grid');
  const [title, setTitle] = useState('Eşsiz Filtre Kahve Deneyimi');
  const [descText, setDescText] = useState('Guatemala çekirdeklerinden süzülen taze aroma kapınızda.');
  const [btnText, setBtnText] = useState('Hemen Al');
  const [targetUrl, setTargetUrl] = useState('http://localhost:3000/register');

  // 2. Renkler & Degradeler (Multi-color Gradient Stops)
  const [bgStart, setBgStart] = useState('#2c160e');
  const [bgMiddle, setBgMiddle] = useState('#3d251e');
  const [bgEnd, setBgEnd] = useState('#4e3629');
  const [bgMiddleEnabled, setBgMiddleEnabled] = useState(true);
  const [gradientAngle, setGradientAngle] = useState(135);
  const [textColor, setTextColor] = useState('#ede0d4');

  // Arka Plan Görseli & Katman
  const [bgImageUrl, setBgImageUrl] = useState('');
  const [overlayOpacity, setOverlayOpacity] = useState(65);

  // 3. Detaylı Tipografi
  const [fontFamily, setFontFamily] = useState('var(--font-sans), sans-serif');
  const [fontWeightTitle, setWeightTitle] = useState('700');
  const [fontWeightDesc, setWeightDesc] = useState('400');
  const [fontSizeTitle, setFontSizeTitle] = useState(22);
  const [fontSizeDesc, setFontSizeDesc] = useState(12);
  const [letterSpacingTitle, setLetterSpacingTitle] = useState(0);
  const [letterSpacingDesc, setLetterSpacingDesc] = useState(0);
  const [lineHeightTitle, setLineHeightTitle] = useState(1.2);
  const [lineHeightDesc, setLineHeightDesc] = useState(1.5);
  const [textAlign, setTextAlign] = useState<'left' | 'center' | 'right'>('left');
  const [padding, setPadding] = useState(24);

  // Ayrı Harf Renkleri
  const [titleColor, setTitleColor] = useState('#ede0d4');
  const [descColor, setDescColor] = useState('#ede0d4');

  // Harf Stilleri ve Dönüşümleri
  const [fontStyleTitle, setFontStyleTitle] = useState<'normal' | 'italic'>('normal');
  const [fontStyleDesc, setFontStyleDesc] = useState<'normal' | 'italic'>('normal');
  const [textTransformTitle, setTextTransformTitle] = useState<'uppercase' | 'lowercase' | 'capitalize' | 'none'>('none');
  const [textTransformDesc, setTextTransformDesc] = useState<'none' | 'uppercase' | 'lowercase' | 'capitalize'>('none');

  // 4. Kenarlık & Köşeler
  const [borderColor, setBorderColor] = useState('#c89d7c');
  const [borderWidth, setBorderWidth] = useState(1);
  const [borderStyle, setBorderStyle] = useState<'solid' | 'dashed' | 'dotted' | 'double' | 'none'>('solid');
  const [borderRadius, setBorderRadius] = useState(16);

  // 5. Kart & Metin Gölgelendirmeleri
  const [shadowColor, setShadowColor] = useState('rgba(44, 22, 14, 0.35)');
  const [shadowBlur, setShadowBlur] = useState(20);
  const [shadowOffsetX, setShadowOffsetX] = useState(0);
  const [shadowOffsetY, setShadowOffsetY] = useState(8);
  const [shadowSpread, setShadowSpread] = useState(0);
  const [textShadowColor, setTextShadowColor] = useState('rgba(0,0,0,0.4)');
  const [textShadowBlur, setTextShadowBlur] = useState(2);

  // 6. Rozet (Badge) Tasarımı
  const [badgeShow, setBadgeShow] = useState(true);
  const [badgeText, setBadgeText] = useState('Sponsorlu Paylaşım');
  const [badgeBgColor, setBadgeBgColor] = useState('rgba(237, 224, 212, 0.15)');
  const [badgeTextColor, setBadgeTextColor] = useState('#ede0d4');
  const [badgeFontSize, setBadgeFontSize] = useState(10);
  const [badgeBorderRadius, setBadgeBorderRadius] = useState(6);

  // 7. Etkileşim & Hover Stilleri
  const [hoverScaleEnabled, setHoverScaleEnabled] = useState(true);
  const [hoverScaleFactor, setHoverScaleFactor] = useState(1.03);
  const [btnBgColor, setBgBtnColor] = useState('#c89d7c');
  const [btnTextColor, setBtnTextColor] = useState('#2c160e');
  const [btnHoverBgColor, setBtnHoverBgColor] = useState('#ede0d4');
  const [btnHoverTextColor, setBtnHoverTextColor] = useState('#2c160e');
  const [btnBorderRadius, setBtnBorderRadius] = useState(8);

  // Buton Çerçevesi & Genişliği
  const [btnBorderColor, setBtnBorderColor] = useState('#c89d7c');
  const [btnBorderWidth, setBtnBorderWidth] = useState(0);
  const [btnBorderStyle, setBtnBorderStyle] = useState<'solid' | 'dashed' | 'dotted' | 'none'>('none');
  const [btnWidthType, setBtnWidthType] = useState<'auto' | 'full'>('auto');

  // Font Seçenekleri
  const fontOptions = [
    { name: 'Plus Jakarta Sans (Modern Sans)', value: 'var(--font-sans), sans-serif' },
    { name: 'Playfair Display (Elegant Serif)', value: 'var(--font-display), serif' },
    { name: 'Inter (Sleek Geometric)', value: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif' },
    { name: 'Outfit (Soft Rounded)', value: '"Outfit", sans-serif' },
    { name: 'Georgia (Classic Editorial)', value: 'Georgia, serif' },
    { name: 'Courier New (Retro Tech)', value: '"Courier New", monospace' },
  ];

  // Presets
  const applyPreset = (preset: 'espresso' | 'mocha' | 'latte' | 'caramel') => {
    switch (preset) {
      case 'espresso':
        setBgStart('#150905');
        setBgMiddle('#1f0e08');
        setBgEnd('#2c160e');
        setBgMiddleEnabled(true);
        setGradientAngle(135);
        setTextColor('#ede0d4');
        setTitleColor('#ede0d4');
        setDescColor('#ede0d4');
        setBgBtnColor('#c89d7c');
        setBtnTextColor('#150905');
        setBtnHoverBgColor('#ede0d4');
        setBtnHoverTextColor('#150905');
        setFontFamily('var(--font-sans), sans-serif');
        setBorderColor('#c89d7c');
        setBorderWidth(0);
        setBorderRadius(16);
        setShadowColor('rgba(21, 9, 5, 0.4)');
        setShadowBlur(20);
        setShadowOffsetY(8);
        setBgImageUrl('');
        setFontStyleTitle('normal');
        setFontStyleDesc('normal');
        setTextTransformTitle('none');
        setTextTransformDesc('none');
        setBtnBorderWidth(0);
        setBtnWidthType('auto');
        break;
      case 'mocha':
        setBgStart('#2c160e');
        setBgMiddle('#3d251e');
        setBgEnd('#4e3629');
        setBgMiddleEnabled(false);
        setGradientAngle(45);
        setTextColor('#f7f3ee');
        setTitleColor('#f7f3ee');
        setDescColor('#ede0d4');
        setBgBtnColor('#e6ccb2');
        setBtnTextColor('#2c160e');
        setBtnHoverBgColor('#f7f3ee');
        setBtnHoverTextColor('#2c160e');
        setFontFamily('var(--font-display), serif');
        setBorderColor('#4e3629');
        setBorderWidth(1);
        setBorderRadius(20);
        setShadowColor('rgba(44, 22, 14, 0.3)');
        setShadowBlur(24);
        setShadowOffsetY(10);
        setBgImageUrl('');
        setFontStyleTitle('normal');
        setFontStyleDesc('normal');
        setTextTransformTitle('none');
        setTextTransformDesc('none');
        setBtnBorderWidth(0);
        setBtnWidthType('auto');
        break;
      case 'latte':
        setBgStart('#a06e46');
        setBgMiddle('#b4855d');
        setBgEnd('#c89d7c');
        setBgMiddleEnabled(true);
        setGradientAngle(180);
        setTextColor('#2c160e');
        setTitleColor('#2c160e');
        setDescColor('#3d251e');
        setBgBtnColor('#ede0d4');
        setBtnTextColor('#2c160e');
        setBtnHoverBgColor('#2c160e');
        setBtnHoverTextColor('#ede0d4');
        setFontFamily('var(--font-sans), sans-serif');
        setBorderColor('rgba(78, 54, 41, 0.15)');
        setBorderWidth(1);
        setBorderRadius(12);
        setShadowColor('rgba(78, 54, 41, 0.12)');
        setShadowBlur(16);
        setShadowOffsetY(6);
        setBgImageUrl('');
        setFontStyleTitle('normal');
        setFontStyleDesc('normal');
        setTextTransformTitle('none');
        setTextTransformDesc('none');
        setBtnBorderWidth(0);
        setBtnWidthType('auto');
        break;
      case 'caramel':
        setBgStart('#b07d4b');
        setBgMiddle('#c2905f');
        setBgEnd('#d4a373');
        setBgMiddleEnabled(false);
        setGradientAngle(225);
        setTextColor('#2c160e');
        setTitleColor('#2c160e');
        setDescColor('#321b0f');
        setBgBtnColor('#2c160e');
        setBtnTextColor('#f7f3ee');
        setBtnHoverBgColor('#ede0d4');
        setBtnHoverTextColor('#2c160e');
        setFontFamily('var(--font-sans), sans-serif');
        setBorderColor('#2c160e');
        setBorderWidth(2);
        setBorderRadius(24);
        setShadowColor('rgba(176, 125, 75, 0.25)');
        setShadowBlur(30);
        setShadowOffsetY(12);
        setBgImageUrl('');
        setFontStyleTitle('normal');
        setFontStyleDesc('normal');
        setTextTransformTitle('none');
        setTextTransformDesc('none');
        setBtnBorderWidth(0);
        setBtnWidthType('auto');
        break;
    }
  };

  // --- KAYDETME (SUBMIT) ---
  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!title.trim() || !targetUrl.trim() || !btnText.trim()) {
      setError('Lütfen Başlık, Hedef Bağlantı ve Buton Yazısı alanlarını doldurun.');
      return;
    }

    // Canva Stil Konfigürasyonunu JSON haline getir
    const constructedBg = bgImageUrl
      ? (bgMiddleEnabled
          ? `linear-gradient(${gradientAngle}deg, rgba(${hexToRgb(bgStart)}, ${overlayOpacity / 100}) 0%, rgba(${hexToRgb(bgMiddle)}, ${overlayOpacity / 100}) 50%, rgba(${hexToRgb(bgEnd)}, ${overlayOpacity / 100}) 100%), url(${bgImageUrl})`
          : `linear-gradient(${gradientAngle}deg, rgba(${hexToRgb(bgStart)}, ${overlayOpacity / 100}) 0%, rgba(${hexToRgb(bgEnd)}, ${overlayOpacity / 100}) 100%), url(${bgImageUrl})`)
      : (bgMiddleEnabled 
          ? `linear-gradient(${gradientAngle}deg, ${bgStart} 0%, ${bgMiddle} 50%, ${bgEnd} 100%)`
          : (bgStart === bgEnd ? bgStart : `linear-gradient(${gradientAngle}deg, ${bgStart} 0%, ${bgEnd} 100%)`));
      
    const config = {
      bgColor: constructedBg,
      textColor,
      fontSizeTitle,
      fontSizeDesc,
      textAlign,
      btnBgColor,
      btnTextColor,
      btnBorderRadius,
      padding,
      descText,
      btnText,

      // Canva Genişletilmiş Parametreleri
      fontFamily,
      fontWeightTitle,
      fontWeightDesc,
      letterSpacingTitle,
      letterSpacingDesc,
      lineHeightTitle,
      lineHeightDesc,
      bgStart,
      bgMiddle,
      bgEnd,
      bgMiddleEnabled,
      gradientAngle,
      borderColor,
      borderWidth,
      borderStyle,
      borderRadius,
      shadowColor,
      shadowBlur,
      shadowOffsetX,
      shadowOffsetY,
      shadowSpread,
      textShadowColor,
      textShadowBlur,
      badgeShow,
      badgeText,
      badgeBgColor,
      badgeTextColor,
      badgeFontSize,
      badgeBorderRadius,
      hoverScaleEnabled,
      hoverScaleFactor,
      btnHoverBgColor,
      btnHoverTextColor,

      // Yeni Canva Parametreleri
      titleColor,
      descColor,
      fontStyleTitle,
      fontStyleDesc,
      textTransformTitle,
      textTransformDesc,
      btnBorderColor,
      btnBorderWidth,
      btnBorderStyle,
      btnWidthType,
      bgImageUrl,
      overlayOpacity
    };

    const formData = new FormData();
    formData.append('title', title);
    formData.append('targetUrl', targetUrl);
    formData.append('location', location);
    formData.append('isDesigned', 'true');
    formData.append('designConfigJson', JSON.stringify(config));

    startTransition(async () => {
      const res = await createAdAction(formData);
      if (res.success && res.ad) {
        setSuccess(true);
        onAdCreated(res.ad);
        setTimeout(() => setSuccess(false), 3000);
      } else {
        setError(res.error || 'Reklam tasarlanıp yayınlanırken bir hata oluştu.');
      }
    });
  };

  const isHorizontal = location === 'header' || location === 'footer';
  
  const getCanvasLayoutClass = () => {
    if (location === 'header' || location === 'footer') return styles.horizontalCanvas;
    if (location === 'sidebar') return styles.sidebarCanvas;
    return styles.gridCanvas;
  };

  return (
    <div className={styles.workspace}>
      
      {/* SOL PANEL: AKORDEON KONTROLLERİ */}
      <div className={`${styles.controlsPanel} glass-panel`}>
        
        {/* AKORDEON 1: ŞABLON VE HEDEF BAĞLANTI */}
        <div className={styles.accordionItem}>
          <button 
            type="button" 
            className={styles.accordionHeader} 
            onClick={() => toggleAccordion('layout')}
          >
            <span className={styles.accordionTitle}>
              <LayoutGrid size={16} /> 1. Şablon & Bağlantı
            </span>
            {activeAccordion === 'layout' ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
          {activeAccordion === 'layout' && (
            <div className={styles.accordionContent}>
              <div className={styles.formGroup}>
                <label className={styles.label}>Reklam Alanı Yerleşimi</label>
                <select 
                  className={styles.select} 
                  value={location} 
                  onChange={(e) => setLocation(e.target.value as any)}
                >
                  <option value="grid">Akış İçi Kart (Gallery Grid - 300x350)</option>
                  <option value="sidebar">Dikey Reklam (Sidebar - 300x250)</option>
                  <option value="header">Üst Yatay (Header - 728x90)</option>
                  <option value="footer">Alt Yatay (Footer - 728x90)</option>
                </select>
              </div>

              <div className={styles.formGroup} style={{ marginTop: '10px' }}>
                <label className={styles.label}>Hedef Bağlantı (URL)</label>
                <input 
                  type="url" 
                  className={styles.input} 
                  value={targetUrl} 
                  onChange={(e) => setTargetUrl(e.target.value)} 
                  placeholder="https://example.com/kampanya" 
                  required
                />
              </div>

              <div className={styles.formGroup} style={{ marginTop: '10px' }}>
                <label className={styles.label}>Arka Plan Görseli URL (Opsiyonel)</label>
                <input 
                  type="url" 
                  className={styles.input} 
                  value={bgImageUrl} 
                  onChange={(e) => setBgImageUrl(e.target.value)} 
                  placeholder="Görsel bağlantısı girin..." 
                />
              </div>

              {bgImageUrl && (
                <div className={styles.formGroup} style={{ marginTop: '10px' }}>
                  <label className={styles.label}>
                    Görsel Üstü Katman Opaklığı
                    <span className={styles.labelVal}>%{overlayOpacity}</span>
                  </label>
                  <input 
                    type="range" 
                    min="0" 
                    max="100" 
                    className={styles.rangeInput} 
                    value={overlayOpacity} 
                    onChange={(e) => setOverlayOpacity(parseInt(e.target.value))} 
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* AKORDEON 2: RENKLER & DEGRADELER */}
        <div className={styles.accordionItem}>
          <button 
            type="button" 
            className={styles.accordionHeader} 
            onClick={() => toggleAccordion('background')}
          >
            <span className={styles.accordionTitle}>
              <Palette size={16} /> 2. Arka Plan & Degradeler
            </span>
            {activeAccordion === 'background' ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
          {activeAccordion === 'background' && (
            <div className={styles.accordionContent}>
              <span className={styles.label}>Tek Tıkla Hazır Temalar</span>
              <div className={styles.templatesRow}>
                <button type="button" onClick={() => applyPreset('espresso')} className={styles.templateBtn} style={{ background: '#2c160e', color: '#ede0d4' }}>Espresso</button>
                <button type="button" onClick={() => applyPreset('mocha')} className={styles.templateBtn} style={{ background: '#4e3629', color: '#f7f3ee' }}>Mocha</button>
                <button type="button" onClick={() => applyPreset('latte')} className={styles.templateBtn} style={{ background: '#c89d7c', color: '#2c160e' }}>Latte</button>
                <button type="button" onClick={() => applyPreset('caramel')} className={styles.templateBtn} style={{ background: '#d4a373', color: '#2c160e' }}>Caramel</button>
              </div>

              <div className={styles.formGroup} style={{ marginTop: '14px', flexDirection: 'row', alignItems: 'center', gap: '8px' }}>
                <input 
                  type="checkbox" 
                  id="bgMiddleEnabled" 
                  checked={bgMiddleEnabled} 
                  onChange={(e) => setBgMiddleEnabled(e.target.checked)}
                  style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                />
                <label htmlFor="bgMiddleEnabled" className={styles.checkboxLabel} style={{ fontSize: '0.8rem', cursor: 'pointer' }}>Üç Renkli Degrade Aktif</label>
              </div>

              <div className={styles.colorPickers} style={{ marginTop: '10px' }}>
                <div className={styles.colorRow}>
                  <input type="color" className={styles.colorInput} value={bgStart} onChange={(e) => setBgStart(e.target.value)} />
                  <span className={styles.colorLabel}>Başlangıç</span>
                </div>
                {bgMiddleEnabled && (
                  <div className={styles.colorRow}>
                    <input type="color" className={styles.colorInput} value={bgMiddle} onChange={(e) => setBgMiddle(e.target.value)} />
                    <span className={styles.colorLabel}>Orta Renk</span>
                  </div>
                )}
                <div className={styles.colorRow}>
                  <input type="color" className={styles.colorInput} value={bgEnd} onChange={(e) => setBgEnd(e.target.value)} />
                  <span className={styles.colorLabel}>Bitiş Rengi</span>
                </div>
                <div className={styles.colorRow}>
                  <input type="color" className={styles.colorInput} value={textColor} onChange={(e) => setTextColor(e.target.value)} />
                  <span className={styles.colorLabel}>Genel Metin</span>
                </div>
              </div>

              {bgStart !== bgEnd && (
                <div className={styles.formGroup} style={{ marginTop: '12px' }}>
                  <label className={styles.label}>
                    Degrade Açısı
                    <span className={styles.labelVal}>{gradientAngle}°</span>
                  </label>
                  <input 
                    type="range" 
                    min="0" 
                    max="360" 
                    className={styles.rangeInput} 
                    value={gradientAngle} 
                    onChange={(e) => setGradientAngle(parseInt(e.target.value))} 
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* AKORDEON 3: TİPOGRAFİ AYRINTILARI */}
        <div className={styles.accordionItem}>
          <button 
            type="button" 
            className={styles.accordionHeader} 
            onClick={() => toggleAccordion('typography')}
          >
            <span className={styles.accordionTitle}>
              <Type size={16} /> 3. Tipografi & Yazı Ayarı
            </span>
            {activeAccordion === 'typography' ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
          {activeAccordion === 'typography' && (
            <div className={styles.accordionContent}>
              <div className={styles.formGroup}>
                <label className={styles.label}>Yazı Tipi (Font Family)</label>
                <select 
                  className={styles.select} 
                  value={fontFamily} 
                  onChange={(e) => setFontFamily(e.target.value)}
                >
                  {fontOptions.map(font => (
                    <option key={font.value} value={font.value}>{font.name}</option>
                  ))}
                </select>
              </div>

              {/* Ayrı Renk Seçiciler */}
              <div className={styles.colorPickers} style={{ marginTop: '10px' }}>
                <div className={styles.colorRow}>
                  <input type="color" className={styles.colorInput} value={titleColor} onChange={(e) => setTitleColor(e.target.value)} />
                  <span className={styles.colorLabel}>Başlık Rengi</span>
                </div>
                <div className={styles.colorRow}>
                  <input type="color" className={styles.colorInput} value={descColor} onChange={(e) => setDescColor(e.target.value)} />
                  <span className={styles.colorLabel}>Açıklama Rengi</span>
                </div>
              </div>

              {/* Başlık Girişi & Detaylar */}
              <div className={styles.formGroup} style={{ marginTop: '12px' }}>
                <label className={styles.label}>Başlık Metni</label>
                <input 
                  type="text" 
                  className={styles.input} 
                  value={title} 
                  onChange={(e) => setTitle(e.target.value)} 
                  maxLength={50}
                />
              </div>

              <div className={styles.grid2Col} style={{ marginTop: '8px' }}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Başlık Boyutu <span className={styles.labelVal}>{fontSizeTitle}px</span></label>
                  <input 
                    type="range" 
                    min="14" 
                    max="36" 
                    className={styles.rangeInput} 
                    value={fontSizeTitle} 
                    onChange={(e) => setFontSizeTitle(parseInt(e.target.value))} 
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Başlık Kalınlığı</label>
                  <select className={styles.select} value={fontWeightTitle} onChange={(e) => setWeightTitle(e.target.value)}>
                    <option value="300">İnce (300)</option>
                    <option value="400">Normal (400)</option>
                    <option value="500">Orta (500)</option>
                    <option value="700">Kalın (700)</option>
                    <option value="800">Ultra Kalın (800)</option>
                  </select>
                </div>
              </div>

              <div className={styles.grid2Col} style={{ marginTop: '8px' }}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Başlık Stili</label>
                  <select className={styles.select} value={fontStyleTitle} onChange={(e) => setFontStyleTitle(e.target.value as any)}>
                    <option value="normal">Düz (Normal)</option>
                    <option value="italic">Eğik (Italic)</option>
                  </select>
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Başlık Harf Yapısı</label>
                  <select className={styles.select} value={textTransformTitle} onChange={(e) => setTextTransformTitle(e.target.value as any)}>
                    <option value="none">Varsayılan (None)</option>
                    <option value="uppercase">TÜMÜ BÜYÜK</option>
                    <option value="lowercase">tümü küçük</option>
                    <option value="capitalize">Baş Harf Büyük</option>
                  </select>
                </div>
              </div>

              <div className={styles.grid2Col} style={{ marginTop: '8px' }}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Harf Boşluğu <span className={styles.labelVal}>{letterSpacingTitle}px</span></label>
                  <input 
                    type="range" 
                    min="-2" 
                    max="6" 
                    step="0.5"
                    className={styles.rangeInput} 
                    value={letterSpacingTitle} 
                    onChange={(e) => setLetterSpacingTitle(parseFloat(e.target.value))} 
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Satır Yüksekliği <span className={styles.labelVal}>{lineHeightTitle}</span></label>
                  <input 
                    type="range" 
                    min="0.9" 
                    max="1.8" 
                    step="0.1"
                    className={styles.rangeInput} 
                    value={lineHeightTitle} 
                    onChange={(e) => setLineHeightTitle(parseFloat(e.target.value))} 
                  />
                </div>
              </div>

              {/* Açıklama Girişi & Detaylar */}
              <div className={styles.formGroup} style={{ marginTop: '12px' }}>
                <label className={styles.label}>Açıklama Metni</label>
                <textarea 
                  className={styles.textarea} 
                  value={descText} 
                  onChange={(e) => setDescText(e.target.value)} 
                  style={{ minHeight: '50px' }}
                  maxLength={120}
                />
              </div>

              <div className={styles.grid2Col} style={{ marginTop: '8px' }}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Açıklama Boyutu <span className={styles.labelVal}>{fontSizeDesc}px</span></label>
                  <input 
                    type="range" 
                    min="10" 
                    max="20" 
                    className={styles.rangeInput} 
                    value={fontSizeDesc} 
                    onChange={(e) => setFontSizeDesc(parseInt(e.target.value))} 
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Açıklama Kalınlığı</label>
                  <select className={styles.select} value={fontWeightDesc} onChange={(e) => setWeightDesc(e.target.value)}>
                    <option value="300">İnce (300)</option>
                    <option value="400">Normal (400)</option>
                    <option value="500">Orta (500)</option>
                    <option value="600">Kalın (600)</option>
                  </select>
                </div>
              </div>

              <div className={styles.grid2Col} style={{ marginTop: '8px' }}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Açıklama Stili</label>
                  <select className={styles.select} value={fontStyleDesc} onChange={(e) => setFontStyleDesc(e.target.value as any)}>
                    <option value="normal">Düz (Normal)</option>
                    <option value="italic">Eğik (Italic)</option>
                  </select>
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Açıklama Harf Yapısı</label>
                  <select className={styles.select} value={textTransformDesc} onChange={(e) => setTextTransformDesc(e.target.value as any)}>
                    <option value="none">Varsayılan (None)</option>
                    <option value="uppercase">TÜMÜ BÜYÜK</option>
                    <option value="lowercase">tümü küçük</option>
                    <option value="capitalize">Baş Harf Büyük</option>
                  </select>
                </div>
              </div>

              <div className={styles.grid2Col} style={{ marginTop: '8px' }}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Harf Boşluğu <span className={styles.labelVal}>{letterSpacingDesc}px</span></label>
                  <input 
                    type="range" 
                    min="-1" 
                    max="4" 
                    step="0.5"
                    className={styles.rangeInput} 
                    value={letterSpacingDesc} 
                    onChange={(e) => setLetterSpacingDesc(parseFloat(e.target.value))} 
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Satır Yüksekliği <span className={styles.labelVal}>{lineHeightDesc}</span></label>
                  <input 
                    type="range" 
                    min="1.0" 
                    max="2.0" 
                    step="0.1"
                    className={styles.rangeInput} 
                    value={lineHeightDesc} 
                    onChange={(e) => setLineHeightDesc(parseFloat(e.target.value))} 
                  />
                </div>
              </div>

              {/* Hizalama & Padding */}
              <div className={styles.grid2Col} style={{ marginTop: '12px' }}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Yazı Hizalama</label>
                  <div className={styles.alignGroup}>
                    <button type="button" onClick={() => setTextAlign('left')} className={`${styles.alignBtn} ${textAlign === 'left' ? styles.alignActive : ''}`}><AlignLeft size={14} /></button>
                    <button type="button" onClick={() => setTextAlign('center')} className={`${styles.alignBtn} ${textAlign === 'center' ? styles.alignActive : ''}`}><AlignCenter size={14} /></button>
                    <button type="button" onClick={() => setTextAlign('right')} className={`${styles.alignBtn} ${textAlign === 'right' ? styles.alignActive : ''}`}><AlignRight size={14} /></button>
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>İç Boşluk (Padding) <span className={styles.labelVal}>{padding}px</span></label>
                  <input 
                    type="range" 
                    min="12" 
                    max="44" 
                    className={styles.rangeInput} 
                    value={padding} 
                    onChange={(e) => setPadding(parseInt(e.target.value))} 
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* AKORDEON 4: ÇERÇEVE & KÖŞELER */}
        <div className={styles.accordionItem}>
          <button 
            type="button" 
            className={styles.accordionHeader} 
            onClick={() => toggleAccordion('border')}
          >
            <span className={styles.accordionTitle}>
              <Square size={16} /> 4. Çerçeve & Köşeler
            </span>
            {activeAccordion === 'border' ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
          {activeAccordion === 'border' && (
            <div className={styles.accordionContent}>
              <div className={styles.grid2Col}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Çerçeve Kalınlığı <span className={styles.labelVal}>{borderWidth}px</span></label>
                  <input 
                    type="range" 
                    min="0" 
                    max="8" 
                    className={styles.rangeInput} 
                    value={borderWidth} 
                    onChange={(e) => setBorderWidth(parseInt(e.target.value))} 
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Köşe Yuvarlaklığı <span className={styles.labelVal}>{borderRadius}px</span></label>
                  <input 
                    type="range" 
                    min="0" 
                    max="36" 
                    className={styles.rangeInput} 
                    value={borderRadius} 
                    onChange={(e) => setBorderRadius(parseInt(e.target.value))} 
                  />
                </div>
              </div>

              <div className={styles.grid2Col} style={{ marginTop: '12px' }}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Çerçeve Tipi</label>
                  <select className={styles.select} value={borderStyle} onChange={(e) => setBorderStyle(e.target.value as any)}>
                    <option value="solid">Düz Çizgi (Solid)</option>
                    <option value="dashed">Kesik Çizgi (Dashed)</option>
                    <option value="dotted">Noktalı Çizgi (Dotted)</option>
                    <option value="double">Çift Çizgi (Double)</option>
                    <option value="none">Çerçevesiz (None)</option>
                  </select>
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Çerçeve Rengi</label>
                  <div className={styles.colorRow} style={{ padding: '4px 8px' }}>
                    <input type="color" className={styles.colorInput} style={{ width: '28px', height: '28px' }} value={borderColor} onChange={(e) => setBorderColor(e.target.value)} />
                    <span className={styles.colorLabel} style={{ fontSize: '0.72rem' }}>Seç</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* AKORDEON 5: GÖLGELENDİRME VE IŞIMA */}
        <div className={styles.accordionItem}>
          <button 
            type="button" 
            className={styles.accordionHeader} 
            onClick={() => toggleAccordion('shadows')}
          >
            <span className={styles.accordionTitle}>
              <Layers size={16} /> 5. Gölgeler (Elevation)
            </span>
            {activeAccordion === 'shadows' ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
          {activeAccordion === 'shadows' && (
            <div className={styles.accordionContent}>
              <span className={styles.label} style={{ marginBottom: '6px' }}>Kart Kutusu Gölgesi (Box Shadow)</span>
              
              <div className={styles.grid2Col}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Yatay Kayma <span className={styles.labelVal}>{shadowOffsetX}px</span></label>
                  <input type="range" min="-15" max="15" className={styles.rangeInput} value={shadowOffsetX} onChange={(e) => setShadowOffsetX(parseInt(e.target.value))} />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Dikey Kayma <span className={styles.labelVal}>{shadowOffsetY}px</span></label>
                  <input type="range" min="-15" max="15" className={styles.rangeInput} value={shadowOffsetY} onChange={(e) => setShadowOffsetY(parseInt(e.target.value))} />
                </div>
              </div>

              <div className={styles.grid2Col} style={{ marginTop: '8px' }}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Bulanıklık (Blur) <span className={styles.labelVal}>{shadowBlur}px</span></label>
                  <input type="range" min="0" max="40" className={styles.rangeInput} value={shadowBlur} onChange={(e) => setShadowBlur(parseInt(e.target.value))} />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Yayılma (Spread) <span className={styles.labelVal}>{shadowSpread}px</span></label>
                  <input type="range" min="-10" max="10" className={styles.rangeInput} value={shadowSpread} onChange={(e) => setShadowSpread(parseInt(e.target.value))} />
                </div>
              </div>

              <div className={styles.formGroup} style={{ marginTop: '8px' }}>
                <label className={styles.label}>Gölge Rengi</label>
                <div className={styles.colorRow} style={{ padding: '4px 8px' }}>
                  <input type="color" className={styles.colorInput} style={{ width: '28px', height: '28px' }} value={shadowColor.startsWith('rgba') ? '#000000' : shadowColor} onChange={(e) => setShadowColor(e.target.value)} />
                  <span className={styles.colorLabel} style={{ fontSize: '0.72rem' }}>Gölge Rengi</span>
                </div>
              </div>

              <span className={styles.label} style={{ marginTop: '14px', marginBottom: '6px', display: 'block' }}>Başlık Metin Gölgesi (Text Shadow)</span>
              <div className={styles.grid2Col}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Metin Gölgesi Bulanıklığı <span className={styles.labelVal}>{textShadowBlur}px</span></label>
                  <input type="range" min="0" max="12" className={styles.rangeInput} value={textShadowBlur} onChange={(e) => setTextShadowBlur(parseInt(e.target.value))} />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Metin Gölge Rengi</label>
                  <div className={styles.colorRow} style={{ padding: '4px 8px' }}>
                    <input type="color" className={styles.colorInput} style={{ width: '28px', height: '28px' }} value={textShadowColor.startsWith('rgba') ? '#000000' : textShadowColor} onChange={(e) => setTextShadowColor(e.target.value)} />
                    <span className={styles.colorLabel} style={{ fontSize: '0.72rem' }}>Seç</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* AKORDEON 6: SPONSORLU ROZETİ */}
        <div className={styles.accordionItem}>
          <button 
            type="button" 
            className={styles.accordionHeader} 
            onClick={() => toggleAccordion('badge')}
          >
            <span className={styles.accordionTitle}>
              <Award size={16} /> 6. Sponsorlu Rozeti (Label)
            </span>
            {activeAccordion === 'badge' ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
          {activeAccordion === 'badge' && (
            <div className={styles.accordionContent}>
              <div className={styles.formGroup} style={{ flexDirection: 'row', alignItems: 'center', gap: '8px' }}>
                <input 
                  type="checkbox" 
                  id="badgeShow" 
                  checked={badgeShow} 
                  onChange={(e) => setBadgeShow(e.target.checked)}
                  style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                />
                <label htmlFor="badgeShow" className={styles.checkboxLabel} style={{ fontSize: '0.8rem', cursor: 'pointer', fontWeight: 600 }}>Rozeti Göster (Show Badge)</label>
              </div>

              {badgeShow && (
                <>
                  <div className={styles.formGroup} style={{ marginTop: '10px' }}>
                    <label className={styles.label}>Rozet Yazısı</label>
                    <input 
                      type="text" 
                      className={styles.input} 
                      value={badgeText} 
                      onChange={(e) => setBadgeText(e.target.value)} 
                      maxLength={25}
                    />
                  </div>

                  <div className={styles.grid2Col} style={{ marginTop: '10px' }}>
                    <div className={styles.formGroup}>
                      <label className={styles.label}>Yazı Boyutu <span className={styles.labelVal}>{badgeFontSize}px</span></label>
                      <input type="range" min="8" max="14" className={styles.rangeInput} value={badgeFontSize} onChange={(e) => setBadgeFontSize(parseInt(e.target.value))} />
                    </div>
                    <div className={styles.formGroup}>
                      <label className={styles.label}>Yuvarlaklık <span className={styles.labelVal}>{badgeBorderRadius}px</span></label>
                      <input type="range" min="0" max="16" className={styles.rangeInput} value={badgeBorderRadius} onChange={(e) => setBadgeBorderRadius(parseInt(e.target.value))} />
                    </div>
                  </div>

                  <div className={styles.colorPickers} style={{ marginTop: '10px' }}>
                    <div className={styles.colorRow}>
                      <input type="color" className={styles.colorInput} value={badgeBgColor.startsWith('rgba') ? '#555555' : badgeBgColor} onChange={(e) => setBadgeBgColor(e.target.value)} />
                      <span className={styles.colorLabel}>Rozet Arka Plan</span>
                    </div>
                    <div className={styles.colorRow}>
                      <input type="color" className={styles.colorInput} value={badgeTextColor} onChange={(e) => setBadgeTextColor(e.target.value)} />
                      <span className={styles.colorLabel}>Rozet Metin</span>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* AKORDEON 7: ETKİLEŞİM & BUTON HOVER */}
        <div className={styles.accordionItem}>
          <button 
            type="button" 
            className={styles.accordionHeader} 
            onClick={() => toggleAccordion('hover')}
          >
            <span className={styles.accordionTitle}>
              <MousePointer size={16} /> 7. Hover Etkileşimi & Buton
            </span>
            {activeAccordion === 'hover' ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
          {activeAccordion === 'hover' && (
            <div className={styles.accordionContent}>
              <div className={styles.formGroup} style={{ flexDirection: 'row', alignItems: 'center', gap: '8px' }}>
                <input 
                  type="checkbox" 
                  id="hoverScaleEnabled" 
                  checked={hoverScaleEnabled} 
                  onChange={(e) => setHoverScaleEnabled(e.target.checked)}
                  style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                />
                <label htmlFor="hoverScaleEnabled" className={styles.checkboxLabel} style={{ fontSize: '0.8rem', cursor: 'pointer', fontWeight: 600 }}>Hover Büyüme Animasyonu</label>
              </div>

              {hoverScaleEnabled && (
                <div className={styles.formGroup} style={{ marginTop: '8px' }}>
                  <label className={styles.label}>Hover Büyüme Oranı <span className={styles.labelVal}>{hoverScaleFactor}x</span></label>
                  <input 
                    type="range" 
                    min="1.01" 
                    max="1.08" 
                    step="0.01"
                    className={styles.rangeInput} 
                    value={hoverScaleFactor} 
                    onChange={(e) => setHoverScaleFactor(parseFloat(e.target.value))} 
                  />
                </div>
              )}

              {/* Buton Metni & Normal Renkleri */}
              <div className={styles.formGroup} style={{ marginTop: '12px' }}>
                <label className={styles.label}>Buton Metni (CTA)</label>
                <input 
                  type="text" 
                  className={styles.input} 
                  value={btnText} 
                  onChange={(e) => setBtnText(e.target.value)} 
                  maxLength={15} 
                  placeholder="Orn: İncele"
                />
              </div>

              <div className={styles.grid2Col} style={{ marginTop: '8px' }}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Buton Yuvarlaklığı <span className={styles.labelVal}>{btnBorderRadius}px</span></label>
                  <input type="range" min="0" max="24" className={styles.rangeInput} value={btnBorderRadius} onChange={(e) => setBtnBorderRadius(parseInt(e.target.value))} />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Buton Genişlik Türü</label>
                  <select className={styles.select} value={btnWidthType} onChange={(e) => setBtnWidthType(e.target.value as any)}>
                    <option value="auto">Otomatik (Auto)</option>
                    <option value="full">Tam Genişlik (100%)</option>
                  </select>
                </div>
              </div>

              <div className={styles.grid2Col} style={{ marginTop: '8px' }}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Buton Çerçeve Kalınlığı <span className={styles.labelVal}>{btnBorderWidth}px</span></label>
                  <input type="range" min="0" max="6" className={styles.rangeInput} value={btnBorderWidth} onChange={(e) => setBtnBorderWidth(parseInt(e.target.value))} />
                </div>
                {btnBorderWidth > 0 && (
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Çerçeve Stili</label>
                    <select className={styles.select} value={btnBorderStyle} onChange={(e) => setBtnBorderStyle(e.target.value as any)}>
                      <option value="solid">Düz (Solid)</option>
                      <option value="dashed">Kesik (Dashed)</option>
                      <option value="dotted">Noktalı (Dotted)</option>
                    </select>
                  </div>
                )}
              </div>

              {btnBorderWidth > 0 && (
                <div className={styles.formGroup} style={{ marginTop: '8px' }}>
                  <label className={styles.label}>Buton Çerçeve Rengi</label>
                  <div className={styles.colorRow} style={{ padding: '4px 8px' }}>
                    <input type="color" className={styles.colorInput} style={{ width: '28px', height: '28px' }} value={btnBorderColor} onChange={(e) => setBtnBorderColor(e.target.value)} />
                    <span className={styles.colorLabel} style={{ fontSize: '0.72rem' }}>Çerçeve</span>
                  </div>
                </div>
              )}

              <span className={styles.label} style={{ marginTop: '12px', marginBottom: '6px', display: 'block' }}>Buton Normal Renkleri</span>
              <div className={styles.colorPickers}>
                <div className={styles.colorRow}>
                  <input type="color" className={styles.colorInput} value={btnBgColor} onChange={(e) => setBgBtnColor(e.target.value)} />
                  <span className={styles.colorLabel}>Arka Plan</span>
                </div>
                <div className={styles.colorRow}>
                  <input type="color" className={styles.colorInput} value={btnTextColor} onChange={(e) => setBtnTextColor(e.target.value)} />
                  <span className={styles.colorLabel}>Yazı Rengi</span>
                </div>
              </div>

              <span className={styles.label} style={{ marginTop: '12px', marginBottom: '6px', display: 'block' }}>Buton Hover (Üzerine Gelince) Renkleri</span>
              <div className={styles.colorPickers}>
                <div className={styles.colorRow}>
                  <input type="color" className={styles.colorInput} value={btnHoverBgColor} onChange={(e) => setBtnHoverBgColor(e.target.value)} />
                  <span className={styles.colorLabel}>Hover Arka Plan</span>
                </div>
                <div className={styles.colorRow}>
                  <input type="color" className={styles.colorInput} value={btnHoverTextColor} onChange={(e) => setBtnHoverTextColor(e.target.value)} />
                  <span className={styles.colorLabel}>Hover Yazı</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* YAYINLAMA MESAJLARI VE YAYINLA BUTONU */}
        <div style={{ marginTop: '10px' }}>
          {error && (
            <div className={styles.errorBox} style={{ color: '#a30000', backgroundColor: 'rgba(163,0,0,0.05)', padding: '10px', borderRadius: '6px', fontSize: '0.85rem', marginBottom: '10px' }}>
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div style={{ color: '#28a745', backgroundColor: 'rgba(40,167,69,0.05)', padding: '10px', borderRadius: '6px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
              <CheckCircle2 size={16} />
              <span>Reklam Başarıyla Yayınlandı!</span>
            </div>
          )}

          <button 
            type="submit" 
            disabled={isPending} 
            onClick={handlePublish}
            className="btn btn-accent" 
            style={{ width: '100%', padding: '12px 0', display: 'flex', justifyContent: 'center' }}
          >
            {isPending ? (
              <>
                <Loader2 className="animate-spin" size={18} />
                <span>Reklam Yayınlanıyor...</span>
              </>
            ) : (
              <>
                <Sparkles size={16} />
                <span>Sitede Yayınla (Publish)</span>
              </>
            )}
          </button>
        </div>

      </div>
      
      {/* SAĞ PANEL: CANLI ETKİLEŞİMLİ PREVIEW KANVASI */}
      <div className={`${styles.canvasArea} glass-panel`}>
        <span className={styles.canvasLabel}>Canva Canlı Önizleme Kanvası (Hover Aktif)</span>
        
        <div 
          className={`${styles.liveCanvas} ${getCanvasLayoutClass()}`}
          style={{
            background: bgImageUrl
              ? (bgMiddleEnabled
                  ? `linear-gradient(${gradientAngle}deg, rgba(${hexToRgb(bgStart)}, ${overlayOpacity / 100}) 0%, rgba(${hexToRgb(bgMiddle)}, ${overlayOpacity / 100}) 50%, rgba(${hexToRgb(bgEnd)}, ${overlayOpacity / 100}) 100%), url(${bgImageUrl}) center/cover no-repeat`
                  : `linear-gradient(${gradientAngle}deg, rgba(${hexToRgb(bgStart)}, ${overlayOpacity / 100}) 0%, rgba(${hexToRgb(bgEnd)}, ${overlayOpacity / 100}) 100%), url(${bgImageUrl}) center/cover no-repeat`)
              : (bgMiddleEnabled 
                  ? `linear-gradient(${gradientAngle}deg, ${bgStart} 0%, ${bgMiddle} 50%, ${bgEnd} 100%)`
                  : (bgStart === bgEnd ? bgStart : `linear-gradient(${gradientAngle}deg, ${bgStart} 0%, ${bgEnd} 100%)`)),
            color: textColor,
            padding: `${padding}px`,
            textAlign: textAlign,
            justifyContent: isHorizontal ? 'center' : 'space-between',
            alignItems: isHorizontal ? 'center' : (textAlign === 'center' ? 'center' : (textAlign === 'right' ? 'flex-end' : 'flex-start')),
            
            // Fonts & Typography
            fontFamily: fontFamily,

            // Borders
            borderColor: borderColor,
            borderWidth: `${borderWidth}px`,
            borderStyle: borderStyle,
            borderRadius: `${borderRadius}px`,

            // Shadows
            boxShadow: `${shadowOffsetX}px ${shadowOffsetY}px ${shadowBlur}px ${shadowSpread}px ${shadowColor}`,

            // CSS Variables for interactive hover effects inside browser preview
            ['--card-hover-scale' as any]: hoverScaleEnabled ? hoverScaleFactor.toString() : '1',
            ['--btn-hover-bg' as any]: btnHoverBgColor,
            ['--btn-hover-color' as any]: btnHoverTextColor
          }}
        >
          {/* Rozet */}
          {badgeShow && (
            <span 
              className={styles.canvasBadge}
              style={{
                backgroundColor: badgeBgColor,
                color: badgeTextColor,
                fontSize: `${badgeFontSize}px`,
                borderRadius: `${badgeBorderRadius}px`,
                alignSelf: isHorizontal ? 'center' : (textAlign === 'center' ? 'center' : (textAlign === 'right' ? 'flex-end' : 'flex-start')),
                marginBottom: isHorizontal ? '0' : '4px'
              }}
            >
              {badgeText}
            </span>
          )}

          {/* Yatay Düzen (Header / Footer) */}
          {isHorizontal ? (
            <div className={styles.designedAdText} style={{ flex: 1, marginLeft: badgeShow ? '12px' : '0', textAlign: textAlign, alignItems: textAlign === 'center' ? 'center' : (textAlign === 'right' ? 'flex-end' : 'flex-start') }}>
              <h3 
                className={styles.designedAdTitle} 
                style={{ 
                  fontSize: `${fontSizeTitle}px`,
                  fontWeight: fontWeightTitle,
                  letterSpacing: `${letterSpacingTitle}px`,
                  lineHeight: lineHeightTitle,
                  color: titleColor,
                  fontStyle: fontStyleTitle,
                  textTransform: textTransformTitle,
                  textShadow: textShadowBlur > 0 ? `0 ${Math.min(textShadowBlur/2, 4)}px ${textShadowBlur}px ${textShadowColor}` : 'none'
                }}
              >
                {title || 'Başlık Girin'}
              </h3>
              <p 
                className={styles.designedAdDesc} 
                style={{ 
                  fontSize: `${fontSizeDesc}px`, 
                  fontWeight: fontWeightDesc,
                  letterSpacing: `${letterSpacingDesc}px`,
                  lineHeight: lineHeightDesc,
                  color: descColor,
                  fontStyle: fontStyleDesc,
                  textTransform: textTransformDesc,
                  marginTop: '4px' 
                }}
              >
                {descText || 'Açıklama girin...'}
              </p>
            </div>
          ) : (
            // Dikey Düzen (Sidebar / Grid)
            <div className={styles.designedAdText} style={{ width: '100%', textAlign: textAlign, alignItems: textAlign === 'center' ? 'center' : (textAlign === 'right' ? 'flex-end' : 'flex-start') }}>
              <h3 
                className={styles.designedAdTitle} 
                style={{ 
                  fontSize: `${fontSizeTitle}px`,
                  fontWeight: fontWeightTitle,
                  letterSpacing: `${letterSpacingTitle}px`,
                  lineHeight: lineHeightTitle,
                  color: titleColor,
                  fontStyle: fontStyleTitle,
                  textTransform: textTransformTitle,
                  marginTop: '8px',
                  textShadow: textShadowBlur > 0 ? `0 ${Math.min(textShadowBlur/2, 4)}px ${textShadowBlur}px ${textShadowColor}` : 'none'
                }}
              >
                {title || 'Başlık Girin'}
              </h3>
              <p 
                className={styles.designedAdDesc} 
                style={{ 
                  fontSize: `${fontSizeDesc}px`, 
                  fontWeight: fontWeightDesc,
                  letterSpacing: `${letterSpacingDesc}px`,
                  lineHeight: lineHeightDesc,
                  color: descColor,
                  fontStyle: fontStyleDesc,
                  textTransform: textTransformDesc,
                  marginTop: '8px' 
                }}
              >
                {descText || 'Açıklama girin...'}
              </p>
            </div>
          )}

          {/* Eylem Butonu */}
          <button 
            type="button"
            className={styles.designedAdBtn}
            style={{
              backgroundColor: btnBgColor,
              color: btnTextColor,
              borderRadius: `${btnBorderRadius}px`,
              padding: isHorizontal ? '8px 16px' : '10px 18px',
              marginTop: isHorizontal ? '0' : '16px',
              marginLeft: isHorizontal && !badgeShow && textAlign === 'right' ? '0' : (isHorizontal ? '20px' : undefined),
              alignSelf: isHorizontal ? 'center' : (textAlign === 'center' ? 'center' : (textAlign === 'right' ? 'flex-end' : 'flex-start')),
              
              // Borders & Width
              borderStyle: btnBorderWidth > 0 ? btnBorderStyle : 'none',
              borderWidth: `${btnBorderWidth}px`,
              borderColor: btnBorderColor,
              width: btnWidthType === 'full' ? '100%' : 'auto'
            }}
          >
            {btnText || 'Keşfet'} <ExternalLink size={12} />
          </button>

        </div>
      </div>

    </div>
  );
}
