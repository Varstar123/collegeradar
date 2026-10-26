'use client';
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main><h1>We couldn’t load the college directory.</h1><p>Please try again in a moment.</p><button className="button" onClick={reset}>Try again</button></main>;
}
