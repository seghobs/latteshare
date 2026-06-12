'use client';

import React, { useActionState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Coffee, AlertCircle, Loader2 } from 'lucide-react';
import { loginAction } from '@/lib/actions';
import styles from '../auth.module.css';

export default function LoginPage() {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(loginAction, null);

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
            <Coffee size={40} style={{ color: 'var(--color-latte)' }} />
          </div>
          <h2 className={styles.title}>Hoş Geldiniz</h2>
          <p className={styles.subtitle}>Kahve kokulu galeriye giriş yapın</p>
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
              placeholder="Orn: latte_lover"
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
              placeholder="••••••••"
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
                <span>Giriş Yapılıyor...</span>
              </>
            ) : (
              'Giriş Yap'
            )}
          </button>
        </form>

        <p className={styles.toggleText}>
          Hesabınız yok mu?
          <Link href="/register" className={styles.link}>
            Kayıt Olun
          </Link>
        </p>
      </div>
    </div>
  );
}
