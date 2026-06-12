'use client';

import React, { useActionState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { UserPlus, AlertCircle, Loader2 } from 'lucide-react';
import { registerAction } from '@/lib/actions';
import styles from '../auth.module.css';

export default function RegisterPage() {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(registerAction, null);

  useEffect(() => {
    if (state?.success) {
      router.push('/');
      router.refresh();
    }
  }, [state, router]);

  return (
    <div className={styles.container}>
      <div className={`${styles.card} glass-panel`}>
        <div className={styles.header}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}>
            <UserPlus size={40} style={{ color: 'var(--color-latte)' }} />
          </div>
          <h2 className={styles.title}>Kayıt Olun</h2>
          <p className={styles.subtitle}>Kahve topluluğumuza katılın ve resimlerinizi paylaşın</p>
        </div>

        <form action={formAction} className={styles.form}>
          {state?.error && (
            <div className={styles.errorBox}>
              <AlertCircle size={16} />
              <span>{state.error}</span>
            </div>
          )}

          <div className={styles.formGroup}>
            <label htmlFor="username" className={styles.label}>
              Kullanıcı Adı
            </label>
            <input
              type="text"
              id="username"
              name="username"
              required
              className={styles.input}
              placeholder="Orn: barista_expert"
              disabled={isPending}
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="password" className={styles.label}>
              Şifre
            </label>
            <input
              type="password"
              id="password"
              name="password"
              required
              className={styles.input}
              placeholder="En az 6 karakter"
              disabled={isPending}
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="confirmPassword" className={styles.label}>
              Şifre Tekrarı
            </label>
            <input
              type="password"
              id="confirmPassword"
              name="confirmPassword"
              required
              className={styles.input}
              placeholder="Şifrenizi doğrulayın"
              disabled={isPending}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '8px' }}
            disabled={isPending}
          >
            {isPending ? (
              <>
                <Loader2 className="animate-spin" size={18} />
                <span>Hesap Oluşturuluyor...</span>
              </>
            ) : (
              'Kayıt Ol'
            )}
          </button>
        </form>

        <p className={styles.toggleText}>
          Zaten hesabınız var mı?
          <Link href="/login" className={styles.link}>
            Giriş Yapın
          </Link>
        </p>
      </div>
    </div>
  );
}
