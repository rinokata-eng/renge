import { TashikaniMascot } from '@/components/TashikaniMascot';

export default function Loading() {
  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center px-5">
      <div className="tashikani-walk">
        <TashikaniMascot size={64} pose="walk" title="読み込み中" />
      </div>
      <p className="mt-3 text-xs font-bold text-[var(--renge-muted)]">タシカニが歩いて向かっています…</p>
    </main>
  );
}
