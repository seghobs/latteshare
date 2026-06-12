import React from 'react';
import Link from 'next/link';

export function formatText(text: string) {
  if (!text) return '';

  // E.g. matches HTTP/HTTPS URLs, @username, or #tag, supporting Turkish/UTF-8 letters
  const regex = /(https?:\/\/[^\s]+|@[a-zA-Z0-9_ğüşıöçĞÜŞİÖÇ]+|#[a-zA-Z0-9_ğüşıöçĞÜŞİÖÇ]+)/g;
  const parts = text.split(regex);

  return parts.map((part, index) => {
    if (part.startsWith('http://') || part.startsWith('https://')) {
      return (
        <Link
          key={index}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: 'var(--color-primary)', fontWeight: 700, textDecoration: 'underline' }}
        >
          {part}
        </Link>
      );
    } else if (part.startsWith('@')) {
      const username = part.slice(1);
      return (
        <Link
          key={index}
          href={`/profile/${username}`}
          style={{ color: 'var(--color-primary)', fontWeight: 700, textDecoration: 'none' }}
        >
          {part}
        </Link>
      );
    } else if (part.startsWith('#')) {
      const tag = part.slice(1);
      return (
        <Link
          key={index}
          href={`/?q=%23${tag}`}
          style={{ color: 'var(--color-latte)', fontWeight: 700, textDecoration: 'none' }}
        >
          {part}
        </Link>
      );
    }
    return part;
  });
}
