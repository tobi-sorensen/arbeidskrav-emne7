import React from 'react';
import payload from 'payload';
import AdminButton from '../../../components/AdminButton';

type Props = {
  params: { slug: string } | Promise<{ slug: string }>;
};

async function initPayloadOnce(): Promise<void> {
  try {
    const { default: payloadConfig } = await import('../../../../payload.config');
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

function renderRichText(content: any): React.ReactNode {
  if (!content) return null;

  if (typeof content === 'string') {
    return <div dangerouslySetInnerHTML={{ __html: content }} />;
  }

  if (!Array.isArray(content)) {
    if (content.root && Array.isArray(content.root.children)) content = content.root.children;
    else if (content.document && Array.isArray(content.document.children)) content = content.document.children;
    else if (content.children && Array.isArray(content.children)) content = content.children;
    else {
      return null;
    }
  }

  const renderTextNode = (node: any, key: number | string): React.ReactNode => {
    if (node === null || node === undefined) return null;
    if (typeof node === 'string') return node;
    const text = node.text ?? '';
    let el: React.ReactNode = text;

    if (node.bold) el = <strong key={key}>{el}</strong>;
    if (node.italic) el = <em key={key}>{el}</em>;
    if (node.underline) el = <u key={key}>{el}</u>;
    if (node.strikethrough) el = <s key={key}>{el}</s>;
    if (node.code) el = <code key={key} style={{ background: 'rgba(0,0,0,0.06)', padding: '2px 6px', borderRadius: 4 }}>{el}</code>;

    if (node.href || node.url) {
      const href = node.href ?? node.url;
      return (
        <a key={key} href={href} target="_blank" rel="noopener noreferrer">
          {el}
        </a>
      );
    }

    return <React.Fragment key={key}>{el}</React.Fragment>;
  };

  const renderChildren = (children: any[]): React.ReactNode => {
    if (!children) return null;
    return children.map((child: any, idx: number) => {
      if (child === null || child === undefined) return null;
      if (typeof child === 'string' || child.text !== undefined) return renderTextNode(child, idx);
      return renderNode(child, idx);
    });
  };

  const renderNode = (node: any, idx: number | string): React.ReactNode => {
    if (!node) return null;

    const type = (node.type ?? node.nodeType ?? node.tag ?? '').toString().toLowerCase();

    const children = node.children ?? [];

    switch (type) {
      case 'paragraph':
      case 'p':
      case '':
        return <p key={idx}>{renderChildren(children)}</p>;

      case 'h1':
      case 'h2':
      case 'h3':
      case 'h4':
      case 'h5':
      case 'h6': {
        const levelRaw = node.level ?? (type.startsWith('h') ? Number(type.slice(1)) : 2);
        const level = Math.min(Math.max(Number(levelRaw) || 2, 1), 6);
        const tagName = `h${level}`;
        return React.createElement(tagName, { key: idx }, renderChildren(children));
      }

      case 'heading':
        return <h2 key={idx}>{renderChildren(children)}</h2>;

      case 'blockquote':
      case 'quote':
        return <blockquote key={idx}>{renderChildren(children)}</blockquote>;

      case 'ul':
      case 'unordered_list':
      case 'bullet':
        return (
          <ul key={idx}>
            {(children || []).map((li: any, i: number) => (
              <li key={i}>{renderChildren(li.children ?? [])}</li>
            ))}
          </ul>
        );

      case 'ol':
      case 'ordered_list':
        return (
          <ol key={idx}>
            {(children || []).map((li: any, i: number) => (
              <li key={i}>{renderChildren(li.children ?? [])}</li>
            ))}
          </ol>
        );

      case 'list-item':
      case 'li':
        return <li key={idx}>{renderChildren(children)}</li>;

      case 'link':
      case 'a': {
        const href = node.url ?? node.href ?? node.value ?? '#';
        return (
          <a key={idx} href={href} target="_blank" rel="noopener noreferrer">
            {renderChildren(children)}
          </a>
        );
      }

      case 'image':
      case 'img': {
        const src = node.url ?? node.src ?? node.data?.src ?? node.value;
        const alt = node.alt ?? node.title ?? '';
        if (!src) return null;
        return (
          <div key={idx} style={{ width: '100%', textAlign: 'center', margin: '14px 0' }}>
            <img src={src} alt={alt} style={{ maxWidth: '100%', height: 'auto', borderRadius: 8 }} />
            {alt ? <div style={{ fontSize: 13, color: '#6b7280', marginTop: 6 }}>{alt}</div> : null}
          </div>
        );
      }

      case 'code':
      case 'pre':
        return (
          <pre key={idx} style={{ background: '#0b1020', color: '#e6eef8', padding: 12, borderRadius: 8, overflowX: 'auto' }}>
            <code>{(children || []).map((c: any) => c.text ?? '').join('')}</code>
          </pre>
        );

      default:
        if (node.text !== undefined) return renderTextNode(node, idx);
        if (Array.isArray(children)) return <div key={idx}>{renderChildren(children)}</div>;
        return null;
    }
  };

  return <>{(content as any[]).map((n: any, i: number) => renderNode(n, i))}</>;
}

async function fetchAvailableTravelogueLinks(): Promise<{ id: string; title: string; slug: string | null }[]> {
  try {
    const res = await (payload as any).find({ collection: 'travelogues' as any, depth: 0, limit: 50, sort: '-date' });
    const docs = res?.docs || [];
    return docs.map((d: any) => ({
      id: d.id ?? d._id,
      title: d.title,
      slug: d.slug ?? null,
    }));
  } catch (err) {
    console.warn('Kunne ikke hente liste over travelogues:', String(err));
    return [];
  }
}

export default async function TraveloguePage(props: Props): Promise<React.ReactNode> {
  const paramsResolved = await (props.params as any);
  const slug = paramsResolved?.slug;

  try {
    await initPayloadOnce();

    let doc: any = null;

    try {
      doc = await (payload as any).findOne({ collection: 'travelogues' as any, id: slug, depth: 1 });
    } catch {
      doc = null;
    }

    if (!doc && slug) {
      try {
        const found = await (payload as any).find({
          collection: 'travelogues' as any,
          where: { slug: { equals: slug } } as any,
          limit: 1,
          depth: 1,
        });
        doc = found?.docs?.[0] ?? null;
      } catch (err) {
        console.warn('Slug-søk feilet (mulig ikke definert):', String(err));
        doc = null;
      }
    }

    if (!doc && slug) {
      try {
        const found = await (payload as any).find({
          collection: 'travelogues' as any,
          where: { _id: { equals: slug } } as any,
          limit: 1,
          depth: 1,
        });
        doc = found?.docs?.[0] ?? null;
      } catch {
        doc = null;
      }
    }

    if (!doc && slug) {
      try {
        const found = await (payload as any).find({
          collection: 'travelogues' as any,
          where: { title: { equals: slug } } as any,
          limit: 1,
          depth: 1,
        });
        doc = found?.docs?.[0] ?? null;
      } catch {
        doc = null;
      }
    }

    if (doc) {
      let imageUrl: string | null = doc._imageUrl ?? null;
      if (!imageUrl) {
        const ci = doc.coverImage ?? doc.image ?? doc.featuredImage ?? null;
        if (ci) {
          imageUrl = (ci.url ?? ci.src ?? ci.fullUrl) ?? null;
          if (!imageUrl) {
            const filename = (ci.filename ?? ci.filenameOnDisk ?? ci.fileName ?? null);
            if (filename) imageUrl = `/uploads/${filename}`;
          }
        }
      }

      if (!imageUrl && doc.coverImage) {
        const ci = doc.coverImage;
        let mediaId: string | null = null;
        if (typeof ci === 'string') mediaId = ci;
        if (ci?.id) mediaId = ci.id;
        if (ci?.value) mediaId = ci.value;

        if (mediaId) {
          try {
            const mediaObj = await (payload as any).findOne({ collection: 'media' as any, id: mediaId, depth: 0 });
            if (mediaObj) {
              imageUrl = (mediaObj.url ?? mediaObj.src) ?? (mediaObj.filename ? `/uploads/${mediaObj.filename}` : null);
            }
          } catch (err) {
            console.warn('Kunne ikke hente mediaObj for travelogue mediaId', mediaId, String(err));
          }
        }
      }

      if (!imageUrl) imageUrl = '/hero.jpg';

      return (
        <main style={{ padding: '28px 20px', maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <h1 style={{ margin: 0, color: 'white' }}>{doc.title}</h1>
            <div>
              <AdminButton />
            </div>
          </div>

          <div style={{ marginTop: 18, borderRadius: 12, overflow: 'hidden', boxShadow: '0 12px 30px rgba(0,0,0,0.12)' }}>
            <div style={{ width: '100%', height: 380, backgroundImage: `url("${imageUrl}")`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
            <div style={{ padding: 20, background: 'linear-gradient(180deg, rgba(255,255,255,0.95), rgba(255,255,255,0.9))' }}>
              {doc.date && <div style={{ color: '#6b7280', marginBottom: 8 }}>{new Date(doc.date).toLocaleDateString()}</div>}
              {doc.ingress && <p style={{ fontSize: 16, marginTop: 4 }}>{doc.ingress}</p>}

              <article style={{ marginTop: 12, color: '#25303a', lineHeight: 1.6 }}>
                {renderRichText(doc.content)}
              </article>
              <a href="/">Gå tilbake</a>
            </div>
          </div>
        </main>
      );
    }

    const available = await fetchAvailableTravelogueLinks();

    type TravelogueLink = { id: string; title: string; slug: string | null };

    return (
      <main style={{ padding: 28, maxWidth: 900, margin: '0 auto' }}>
        <h1>Reisebrev ikke funnet</h1>
        <p>Vi fant ikke reisebrevet du prøvde å åpne: <strong>{slug}</strong></p>

        {available.length > 0 ? (
          <>
            <p>Her er noen reisebrev du kan åpne:</p>
            <ul>
              {available.map((a: TravelogueLink) => {
                const link = a.slug ? `/reisebrev/${a.slug}` : `/reisebrev/${a.id}`;
                return (
                  <li key={a.id}>
                    <a href={link}>{a.title} {a.slug ? <em>({a.slug})</em> : null}</a>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <p>Det finnes ingen reisebrev i databasen ennå.</p>
        )}

        <p style={{ marginTop: 18 }}>
          <a href="/">Gå tilbake</a>
        </p>
      </main>
    );
  } catch (err) {
    console.error('Feil ved henting av reisebrev:', String(err));
    return (
      <div className="container" style={{ padding: 40 }}>
        <h1>Feil</h1>
        <p>Noe gikk galt ved henting av reisebrev. Sjekk server-konsoll for detaljer.</p>
      </div>
    );
  }
}