import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { MiloMascot } from '../components/illustrations/MiloMascot';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-ivory dark:bg-darkbg text-ink dark:text-white flex flex-col items-center justify-center px-4 text-center">
      <MiloMascot variant="error" className="w-56 h-56" />
      <h1 className="mt-4 font-heading font-bold text-3xl sm:text-4xl">Page not found</h1>
      <p className="mt-2 text-sm text-ink/65 dark:text-white/65 max-w-md">
        Milo looked everywhere, but this conversation or page does not exist.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-ink text-white dark:bg-lavender dark:text-ink text-sm font-semibold"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Home
      </Link>
    </div>
  );
}
