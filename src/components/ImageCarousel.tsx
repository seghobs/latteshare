'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Heart } from 'lucide-react';
import styles from './ImageCarousel.module.css';

interface ImageCarouselProps {
  imageId: string;
  urls: string[];
  title: string;
}

export default function ImageCarousel({ imageId, urls, title }: ImageCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showHeart, setShowHeart] = useState(false);

  const handleDoubleClick = () => {
    setShowHeart(true);
    // Dispatch custom event to trigger LikeButton's action
    const event = new CustomEvent(`like-image-${imageId}`, { bubbles: true });
    window.dispatchEvent(event);

    setTimeout(() => {
      setShowHeart(false);
    }, 800);
  };

  if (!urls || urls.length === 0) {
    return null;
  }

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev === 0 ? urls.length - 1 : prev - 1));
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev === urls.length - 1 ? 0 : prev + 1));
  };

  const handleDotClick = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex(index);
  };

  const hasMultiple = urls.length > 1;

  return (
    <div className={styles.carouselContainer} onDoubleClick={handleDoubleClick}>
      {showHeart && (
        <div className={styles.doubleClickHeart}>
          <Heart size={72} fill="#ffffff" stroke="#ffffff" />
        </div>
      )}
      <div 
        className={styles.slider} 
        style={{ transform: `translateX(-${currentIndex * 100}%)` }}
      >
        {urls.map((url, index) => (
          <div key={index} className={styles.slide}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img 
              src={url} 
              alt={`${title} - Görsel ${index + 1}`} 
              className={styles.carouselImage}
            />
          </div>
        ))}
      </div>

      {hasMultiple && (
        <>
          <button 
            type="button" 
            className={`${styles.navButton} ${styles.prevButton}`} 
            onClick={handlePrev}
            aria-label="Önceki Görsel"
          >
            <ChevronLeft size={24} />
          </button>

          <button 
            type="button" 
            className={`${styles.navButton} ${styles.nextButton}`} 
            onClick={handleNext}
            aria-label="Sonraki Görsel"
          >
            <ChevronRight size={24} />
          </button>

          <div className={styles.dotsContainer}>
            {urls.map((_, index) => (
              <button
                key={index}
                type="button"
                className={`${styles.dot} ${currentIndex === index ? styles.activeDot : ''}`}
                onClick={(e) => handleDotClick(index, e)}
                aria-label={`Görsel ${index + 1}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
