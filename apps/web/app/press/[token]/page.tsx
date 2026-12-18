'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Download, Share2 } from 'lucide-react';
import PortalNavbar from '@/components/PortalNavbar';
import { apiFetch } from '@/lib/api';
import { PressPhoto } from '@/lib/types';

export default function PressPhotoPage() {
  const params = useParams<{ token: string }>();
  const [photo, setPhoto] = useState<PressPhoto | null>(null);
  const [gallery, setGallery] = useState<PressPhoto[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!params?.token) return;
    apiFetch<{ photo: PressPhoto; gallery: PressPhoto[] }>(`/public/press/${encodeURIComponent(params.token)}`)
      .then((res) => {
        setPhoto(res.photo);
        setGallery(res.gallery);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Photo not found'));
  }, [params?.token]);

  return (
    <div className="min-h-screen bg-paper pb-16 text-ink">
      <PortalNavbar />
      <main className="mx-auto max-w-[920px] px-5 pt-8">
        {error ? (
          <div className="iul-card p-8 text-center text-red-700">{error}</div>
        ) : !photo ? (
          <div className="iul-card p-8 text-center text-muted">Loading official press photo...</div>
        ) : (
          <div className="space-y-6">
            <div className="iul-card overflow-hidden">
              <div className="border-b border-[var(--hair)] bg-navy p-5 text-white">
                <div className="label text-gold-soft">Official University Press &amp; Photo Drop</div>
                <h1 className="mt-1 font-serif text-[28px]">{photo.vcName}</h1>
                <p className="text-[14px] text-white/80">
                  {photo.universityName} · AIU North Zone VC Meet 2026–27
                </p>
              </div>
              <img src={photo.imageUrl} alt={photo.title} className="max-h-[460px] w-full object-cover" />
              <div className="p-5">
                <h2 className="font-serif text-[22px] text-navy">{photo.title}</h2>
                <p className="mt-1 text-[14px] text-ink">{photo.caption}</p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <a href={photo.imageUrl} download={`${photo.pressToken}.jpg`} className="btn-primary">
                    <Download size={15} /> Download High-Res Photo
                  </a>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(window.location.href)}
                    className="btn-ghost"
                  >
                    <Share2 size={15} /> Copy Press Link
                  </button>
                </div>
              </div>
            </div>

            {gallery.length > 1 && (
              <div className="iul-card p-5">
                <h3 className="font-serif text-[20px] text-navy">More Photos for {photo.universityName}</h3>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {gallery.map((g) => (
                    <div key={g.id} className="overflow-hidden rounded-sharp border border-[var(--hair)] bg-white">
                      <img src={g.imageUrl} alt={g.title} className="h-44 w-full object-cover" />
                      <div className="p-3">
                        <div className="font-semibold text-navy">{g.title}</div>
                        <div className="text-[12px] text-muted">{g.caption}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
