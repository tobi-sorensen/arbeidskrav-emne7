'use client';

import React from 'react';
import { useRouter } from 'next/navigation';

export default function AdminButton() {
  const router = useRouter();

  return (
    <button
      type="button"
      className="admin-btn"
      onClick={() => {
        router.push('/admin');
      }}
    >
      Gå til admin
    </button>
  );
}