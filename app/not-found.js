import Link from 'next/link';

export default function NotFound() {
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
      <div className="card card-pad" style={{ maxWidth: 420, textAlign: 'center' }}>
        <h1 style={{ fontSize: 22 }}>Page not found</h1>
        <p className="muted">This page doesn&apos;t exist, or the link is old.</p>
        <Link href="/" className="btn primary">
          Back to Overview
        </Link>
      </div>
    </div>
  );
}
