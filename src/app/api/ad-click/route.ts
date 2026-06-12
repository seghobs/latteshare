import { NextRequest, NextResponse } from 'next/server';
import { incrementAdClick } from '@/lib/db';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  const target = searchParams.get('url');

  if (id) {
    incrementAdClick(id);
  }

  if (target) {
    try {
      return NextResponse.redirect(new URL(target));
    } catch {
      // Geçersiz bir URL ise anasayfaya yönlendir
      return NextResponse.redirect(new URL('/', request.url));
    }
  }

  return NextResponse.redirect(new URL('/', request.url));
}
