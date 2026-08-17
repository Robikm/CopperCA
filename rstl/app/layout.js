import './globals.css';
import Link from 'next/link';
import { getSession } from '@/lib/supabase/server';

export const metadata = {
  title: 'RSTL Africa — Copperbelt Intelligence',
  description: 'Producer, cathode, blister and logistics intelligence for the Central African Copperbelt. Verified traders only.',
};

export default async function RootLayout({ children }) {
  const { user, profile, isAdmin } = await getSession();
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;700&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet" />
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      </head>
      <body>
        <nav className="top">
          <Link href="/" className="brand">RSTL <span>AFRICA</span> · INTEL</Link>
          <div className="links">
            {user ? (<>
              {profile?.status === 'approved' || isAdmin ? <Link href="/dashboard">Dashboard</Link> : <Link href="/pending">Account status</Link>}
              {isAdmin && <Link href="/admin">Admin</Link>}
              <span style={{color:'var(--muted)'}}>{user.email}</span>
              <form action="/auth/signout" method="post"><button className="btn ghost small">Sign out</button></form>
            </>) : (<>
              <Link href="/login">Sign in</Link>
              <Link href="/register" className="btn small">Request access</Link>
            </>)}
          </div>
        </nav>
        {children}
        <footer>
          <span>© {new Date().getFullYear()} RSTL Africa Ltd · Ndola, Zambia · Logistics & commodity trading across DRC · Zambia · Tanzania · South Africa</span>
          <span>Data is indicative and for verified counterparties only.</span>
        </footer>
      </body>
    </html>
  );
}
