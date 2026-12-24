import Link from 'next/link';
import { ArrowDown, Lightbulb, Search, Sparkles, Users } from 'lucide-react';
import { TashikaniMascot } from '@/components/TashikaniMascot';
import { TashikaniTap } from '@/components/TashikaniTap';

function Step({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-[var(--renge-border)] bg-white p-4">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--renge-lotus-soft)]">
        {icon}
      </div>
      <div>
        <h3 className="text-sm font-bold text-[var(--renge-ink)]">{title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-[var(--renge-muted)]">{body}</p>
      </div>
    </div>
  );
}

function Arrow() {
  return (
    <div className="flex justify-center py-1 text-[var(--tashikani-red)]">
      <ArrowDown className="h-5 w-5" strokeWidth={2.5} />
    </div>
  );
}

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-md px-5 pb-28 pt-6">
      <p className="text-[11px] font-bold tracking-widest text-[var(--tashikani-red)]">ABOUT</p>
      <h1 className="mt-1 text-2xl font-bold text-[var(--renge-ink)]">Renge（レンゲ）とは？</h1>
      <p className="mt-2 text-sm font-bold text-[var(--renge-ink)]">みんなで作るここだけのデータベース</p>
      <p className="mt-2 text-sm leading-relaxed text-[var(--renge-muted)]">
        「これにはアレが必要なのに、調べても出てこない」。
        そんな困ったを、みんなの報告でデータベースにして解決する場所です。
      </p>

      <section className="mt-6 rounded-2xl border border-[var(--renge-lotus)] bg-[var(--renge-lotus-soft)] p-4">
        <div className="flex items-center gap-3">
          <TashikaniMascot size={56} className="shrink-0" />
          <h2 className="text-base font-bold text-[var(--renge-ink)]">名前の由来</h2>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[var(--renge-ink)]">
          始まりは、担々麺を食べたときの小さな困りごとでした。
          担々麺には穴あきレンゲが絶対に必要。でも、どのお店で出てくるのかは、調べても分からない。
          「必要なものがあるかどうか」をみんなで集めれば、きっと誰かの役に立つ。
          そんな原点のエピソードから、このサービスは「Renge」と名付けられました。
        </p>
      </section>

      <h2 className="mt-7 text-base font-bold text-[var(--renge-ink)]">仕組みは、こうなっています</h2>
      <div className="mt-3">
        <Step
          icon={<Lightbulb className="h-5 w-5 text-[var(--tashikani-red)]" />}
          title="1. ミツケテ（テーマ提案）"
          body="「〇〇には〇〇が必要！」という困りごとを提案します。たとえば「焼きそばには紅生姜が必要」。"
        />
        <Arrow />
        <Step
          icon={<TashikaniMascot size={30} title="タシカニ" />}
          title="2. たしかに（共感）"
          body="「私もそこ、かゆかった！」と思ったらタシカニを押します。タシカニが集まるほど、その困りごとはみんなのものになります。"
        />
        <Arrow />
        <Step
          icon={<Sparkles className="h-5 w-5 text-[var(--tashikani-red)]" />}
          title="3. ミッケ募集中のミツケテ（正式テーマ）"
          body="たしかにが集まった提案は正式テーマに昇格し、対象のお店や場所のリストが作られます。考案したミッケの名前も残ります。"
        />
        <Arrow />
        <Step
          icon={<Users className="h-5 w-5 text-[var(--tashikani-red)]" />}
          title="4. ミッケ（会員）の報告"
          body="実際に行ったミッケが「あった／なかった」を1タップで報告します。報告するとトークンがもらえます。"
        />
        <Arrow />
        <Step
          icon={<Search className="h-5 w-5 text-[var(--tashikani-red)]" />}
          title="5. みんなで使えるデータベースに"
          body="報告が集まると「あり●％／なし●％」が見えるようになり、次に行く人の判断材料になります。"
        />
      </div>

      <h2 className="mt-7 text-base font-bold text-[var(--renge-ink)]">登場人物</h2>
      <div className="mt-3 space-y-3">
        <div className="rounded-2xl border border-[var(--renge-border)] bg-white p-4">
          <h3 className="text-sm font-bold text-[var(--renge-ink)]">ミッケ</h3>
          <p className="mt-1 text-xs leading-relaxed text-[var(--renge-muted)]">
            Rengeの会員のこと。見つける人、という意味です。報告や提案でトークン（億単位！）が貯まります。
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--renge-border)] bg-white p-4">
          <h3 className="text-sm font-bold text-[var(--renge-ink)]">ミツケテ</h3>
          <p className="mt-1 text-xs leading-relaxed text-[var(--renge-muted)]">
            「これをデータベースにしてほしい」という依頼のこと。誰の提案かも表示されます。
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--renge-border)] bg-white p-4">
          <div className="flex items-center gap-3">
            <TashikaniTap size={48} />
            <h3 className="text-sm font-bold text-[var(--renge-ink)]">タシカニ</h3>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[var(--renge-muted)]">
            Rengeのキャラクター。シオマネキがモデルで、「招く」縁起を担いでいます。
            普段は座っていますが、たしかにを押すとスクッと立ち上がって歩き出し、無機質な声で「タシカニ」と言います。
          </p>
        </div>
      </div>

      <div className="mt-7 space-y-2.5">
        <Link
          href="/requests/new"
          className="tap-scale block w-full rounded-2xl bg-[var(--tashikani-red)] py-3.5 text-center text-sm font-bold text-white"
        >
          ミツケテを提案してみる
        </Link>
        <Link
          href="/"
          className="tap-scale block w-full rounded-xl border border-[var(--renge-border)] bg-white py-3 text-center text-sm font-bold text-[var(--renge-muted)]"
        >
          ホームへ戻る
        </Link>
      </div>
    </main>
  );
}
