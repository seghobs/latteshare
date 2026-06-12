import React from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/actions';
import UploadForm from '@/components/UploadForm';

export default async function UploadPage() {
  const session = await getSession();

  // Giriş yapılmamışsa giriş ekranına yönlendir
  if (!session) {
    redirect('/login');
  }

  return (
    <div style={{ padding: '24px 0' }}>
      <UploadForm />
    </div>
  );
}
