import React from 'react';
import AdminButton from '../components/AdminButton';
import payload from 'payload';

async function initPayloadOnce(): Promise<void> {
  try {
    const { default: payloadConfig } = await import('../../payload.config');
    if (!(payload as any).isInitialized) {
      await (payload as any).init({
        secret: process.env.PAYLOAD_SECRET || 'dev-secret',
        mongoURL: undefined,
        express: false,
        config: payloadConfig,
      } as any);
      (payload as any).isInitialized = true;
    }
  } catch (err) {
    console.error('initPayloadOnce feil:', String(err));
    throw err;
  }
}

async function getHeroFromPayload() {
  try {
    await initPayloadOnce();
    const res = await (payload as any).find({ collection: 'homepage' as any, limit: 1, depth: 1 });
    const doc = res?.docs?.[0] ?? null;
    if (!doc) return null;

    let imageUrl: string | null = null;
    const hi = doc.heroImage;
    if (hi) {
      imageUrl = (hi.url ?? hi.src ?? hi.fullUrl) ?? null;
      if (!imageUrl) {
        const filename = (hi.filename ?? hi.filenameOnDisk ?? null);
        if (filename) imageUrl = `/uploads/${filename}`;
      }
      if (!imageUrl) {
        let mediaId: string | null = null;
        if (typeof hi === 'string') mediaId = hi;
        if (hi?.id) mediaId = hi.id;
        if (hi?.value) mediaId = hi.value;
        if (mediaId) {
          try {
            const mediaObj = await (payload as any).findOne({ collection: 'media' as any, id: mediaId, depth: 0 });
            if (mediaObj) imageUrl = (mediaObj.url ?? (mediaObj.filename ? `/uploads/${mediaObj.filename}` : null)) ?? null;
          } catch (e) {
            console.warn('Kunne ikke hente media for heroImage', String(e));
          }
        }
      }
    }

    return {
      title: doc.title ?? '',
      subtitle: doc.subtitle ?? '',
      ctaText: doc.ctaText ?? '',
      ctaLink: doc.ctaLink ?? '',
      overlayDarkness: typeof doc.overlayDarkness === 'number' ? doc.overlayDarkness : 0.35,
      imageUrl: imageUrl ?? '/hero.jpg',
    };
  } catch (err) {
    console.error('Error fetching homepage hero:', String(err));
    return null;
  }
}

async function getCoursesFromPayload() {
  try {
    await initPayloadOnce();
    const result = await (payload as any).find({ collection: 'courses' as any, depth: 1 });
    const docs = result?.docs || [];

    const mapped = await Promise.all(
      docs.map(async (c: any) => {
        let imgUrl: string | null = null;
        const li = c.locationImage;

        if (li) {
          imgUrl = li.url ?? li.src ?? li.fullUrl ?? null;
          if (!imgUrl) {
            const filename = (li.filename ?? li.filenameOnDisk ?? null);
            if (filename) imgUrl = `/uploads/${filename}`;
          }
        }

        if (!imgUrl && li) {
          let mediaId: string | null = null;
          if (typeof li === 'string') mediaId = li;
          if (li?.id) mediaId = li.id;
          if (li?.value) mediaId = li.value;
          if (mediaId) {
            try {
              const mediaObj = await (payload as any).findOne({ collection: 'media' as any, id: mediaId, depth: 0 });
              if (mediaObj) imgUrl = mediaObj.url ?? mediaObj.src ?? (mediaObj.filename ? `/uploads/${mediaObj.filename}` : null);
            } catch (err) {
              console.warn('Kunne ikke finne media for id', mediaId, String(err));
            }
          }
        }

        if (!imgUrl) imgUrl = '/hero.jpg';

        return { ...c, _imageUrl: imgUrl };
      })
    );

    return mapped;
  } catch (err) {
    console.error('Error fetching courses:', String(err));
    return [];
  }
}

async function getTraveloguesFromPayload() {
  try {
    await initPayloadOnce();
    const result = await (payload as any).find({
      collection: 'travelogues' as any,
      depth: 1,
      sort: '-date',
    });
    const docs = result?.docs || [];

    const mapped = await Promise.all(
      docs.map(async (t: any) => {
        let imgUrl: string | null = null;
        const ci = t.coverImage;

        if (ci) {
          imgUrl = ci.url ?? ci.src ?? ci.fullUrl ?? null;
          if (!imgUrl) {
            const filename = (ci.filename ?? ci.filenameOnDisk ?? null);
            if (filename) imgUrl = `/uploads/${filename}`;
          }
        }

        if (!imgUrl && ci) {
          let mediaId: string | null = null;
          if (typeof ci === 'string') mediaId = ci;
          if (ci?.id) mediaId = ci.id;
          if (ci?.value) mediaId = ci.value;
          if (mediaId) {
            try {
              const mediaObj = await (payload as any).findOne({
                collection: 'media' as any,
                id: mediaId,
                depth: 0,
              });
              if (mediaObj) imgUrl = mediaObj.url ?? mediaObj.src ?? (mediaObj.filename ? `/uploads/${mediaObj.filename}` : null);
            } catch (err) {
              console.warn('Kunne ikke hente media for travelogue mediaId', mediaId, String(err));
            }
          }
        }

        if (!imgUrl) imgUrl = '/hero.jpg';

        return { ...t, _imageUrl: imgUrl };
      })
    );

    return mapped;
  } catch (err) {
    console.error('Error fetching travelogues:', String(err));
    return [];
  }
}

function renderRichTextFallback(content: any): React.ReactNode {
  if (!content) return null;
  if (typeof content === 'string') return <div dangerouslySetInnerHTML={{ __html: content }} />;
  if (Array.isArray(content)) {
    return content.map((block, i) => {
      if (!block) return null;
      const text = (block.children || []).map((c: any) => c.text || '').join('');
      if (block.type === 'paragraph') return <p key={i}>{text}</p>;
      if (block.type && block.type.startsWith('h')) return React.createElement(block.type, { key: i }, text);
      return <p key={i}>{text}</p>;
    });
  }
  if (content.root?.children) return renderRichTextFallback(content.root.children);
  if (content.children) return renderRichTextFallback(content.children);
  return null;
}

export default async function HomePage() {
  const [hero, courses, travelogues] = await Promise.all([
    getHeroFromPayload(),
    getCoursesFromPayload(),
    getTraveloguesFromPayload(),
  ]);

  return (
    <section className="page" style={{ minHeight: '100vh', fontFamily: '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial' }}>
      <header
        style={{
          width: '100%',
          minHeight: 360,
          backgroundImage: `url("${hero?.imageUrl ?? '/hero.jpg'}")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          display: 'flex',
          alignItems: 'center',
          color: '#fff',
          position: 'relative',
        }}
      >
        <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, rgba(0,24,36,${hero?.overlayDarkness ?? 0.36}), rgba(0,0,0,0.18))`, zIndex: 0 }} />
        <div style={{ position: 'relative', zIndex: 2, width: '100%', maxWidth: 1200, margin: '0 auto', padding: '40px 24px', display: 'flex', alignItems: 'center', gap: 24 }}>
          <div style={{ flex: '0 0 640px', background: 'rgba(255,255,255,0.03)', padding: 28, borderRadius: 12, boxShadow: '0 18px 40px rgba(0,0,0,0.28)' }}>
            <h1 style={{ margin: 0, fontSize: 44, color: '#fff', lineHeight: 1.05, textShadow: '0 8px 24px rgba(0,0,0,0.45)' }}>{hero?.title ?? 'Velkommen til Point Break'}</h1>
            {hero?.subtitle ? <p style={{ marginTop: 12, color: 'rgba(255,255,255,0.9)', fontSize: 16 }}>{hero.subtitle}</p> : null}
            <div style={{ marginTop: 16 }}>
              {hero?.ctaText ? (
                <a href={hero.ctaLink || '/admin'} style={{ display: 'inline-block', background: 'linear-gradient(180deg,#ff9a4a,#ff7a21)', color: '#fff', padding: '10px 16px', borderRadius: 8, textDecoration: 'none', boxShadow: '0 10px 24px rgba(0,0,0,0.2)' }}>
                  {hero.ctaText}
                </a>
              ) : (
                <AdminButton />
              )}
            </div>
          </div>

          <div style={{ flex: 1 }} />
        </div>
      </header>

      <main style={{ maxWidth: 1200, margin: '28px auto', padding: '0 24px 80px 24px' }}>

        <section aria-labelledby="courses-heading">
  <h2 id="courses-heading" style={{ color: '#fff', fontSize: 26, margin: '8px 0 12px' }}>Våre kurs</h2>

  {courses.length === 0 ? (
    <p>Ingen kurs funnet.</p>
  ) : (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(560px, 1fr))', gap: 20 }}>
      {courses.map((c: any, i: number) => {
        const courseId = c.id ?? c._id ?? i;
        return (
          <article
            key={courseId}
            style={{
              borderRadius: 12,
              overflow: 'hidden',
              boxShadow: '0 12px 30px rgba(0,0,0,0.12)',
              background: '#fff',
            }}
            aria-labelledby={`course-title-${courseId}`}
          >
            <div
              style={{
                position: 'relative',
                minHeight: 180,
                backgroundImage: `url("${c._imageUrl}")`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
              role="img"
              aria-label={c.title ?? 'Kursbilde'}
            >
              <div
                style={{
                  position: 'absolute',
                  left: 12,
                  bottom: 12,
                  background: 'linear-gradient(180deg, rgba(0,0,0,0.56), rgba(0,0,0,0.36))',
                  color: '#fff',
                  padding: '12px 16px',
                  borderRadius: 6,
                  maxWidth: '70%',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div>
                  <h3 id={`course-title-${courseId}`} style={{ margin: 0, fontSize: 20 }}>{c.title}</h3>
                  <p style={{ margin: '6px 0 0', fontSize: 13, color: '#e6f7ff' }}>
                    Pris: <strong style={{ color: '#fff' }}>{c.price ?? '—'}</strong> NOK — Plasser:{' '}
                    <strong style={{ color: '#fff' }}>{c.spots ?? '—'}</strong>
                  </p>
                  {c.highlights ? <p style={{ margin: '8px 0 0', fontSize: 13, color: '#e6f7ff' }}>{c.highlights}</p> : null}
                </div>

                <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                  <button
                    className="btn btn-light"
                    style={{
                      padding: '8px 12px',
                      borderRadius: 8,
                      background: 'rgba(255,255,255,0.92)',
                      color: '#08303a',
                      textDecoration: 'none',
                      fontWeight: 700,
                      fontSize: 13,
                    }}
                    aria-label={`Les mer om ${c.title}`}
                  >
                    Les mer
                  </button>

                  <button
                    className="btn btn-primary"
                    style={{
                      padding: '8px 12px',
                      borderRadius: 8,
                      background: 'linear-gradient(180deg,#ff8a3d,#ff7a21)',
                      color: '#fff',
                      textDecoration: 'none',
                      fontWeight: 700,
                      fontSize: 13,
                      boxShadow: '0 6px 18px rgba(0,0,0,0.18)',
                    }}
                    aria-label={`Bestill plass på ${c.title}`}
                  >
                    Bestill
                  </button>
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  )}
</section>

        <section aria-labelledby="travel-heading" style={{ marginTop: 28 }}>
          <h2 id="travel-heading" style={{ color: '#ffffffff', fontSize: 26, margin: '8px 0 12px' }}>Reisebrev</h2>

          {travelogues.length === 0 ? (
            <p>Ingen reisebrev funnet.</p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(560px, 1fr))', gap: 20 }}>
              {travelogues.map((t: any, idx: number) => {
                const slugOrId = t.slug ?? t.id ?? t._id ?? idx;
                return (
                  <a key={slugOrId} href={`/reisebrev/${slugOrId}`} style={{ textDecoration: 'none' }}>
                    <article style={{ borderRadius: 12, overflow: 'hidden', boxShadow: '0 12px 30px rgba(0,0,0,0.12)', background: '#fff' }}>
                      <div style={{ display: 'flex', gap: 0, minHeight: 140, alignItems: 'stretch' }}>
                        <div style={{ flex: '0 0 240px', backgroundImage: `url("${t._imageUrl}")`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
                        <div style={{ padding: 18, flex: 1 }}>
                          <h3 style={{ margin: '0 0 6px 0', color: '#0f3b44' }}>{t.title}</h3>
                          {t.date && <div style={{ color: '#557077', fontSize: 13, marginBottom: 8 }}>{new Date(t.date).toLocaleDateString()}</div>}
                          {t.ingress && <p style={{ margin: 0, color: '#2b5a61' }}>{t.ingress}</p>}
                        </div>
                      </div>
                    </article>
                  </a>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </section>
  );
}