import Link from 'next/link';

const sections: [string, string[]][] = [
  ['1. 取得する情報', [
    '会員登録時に、メールアドレスとミッケ名（表示名）を取得します。パスワードは認証基盤により安全に管理され、運営が平文で保持することはありません。',
    '報告、ミツケテ（テーマ提案）、コメント、「たしかに」の記録、トークンの獲得履歴を取得します。',
    '「現在地から近い順」を使う場合、端末の位置情報はお使いのブラウザ内での距離計算にのみ使われ、サーバーに保存されません。',
  ]],
  ['2. 利用目的', [
    '取得した情報は、本サービスの提供（ログイン、報告・提案の表示、トークンの付与、確認メールの送信等）、不正利用の防止、サービスの改善のために利用します。',
    'ミッケ名、報告・提案の内容、「たしかに」の獲得数などは、サービス上で他のユーザーに公開されます。メールアドレスが公開されることはありません。',
  ]],
  ['3. 第三者提供・外部サービス', [
    '運営は、法令に基づく場合を除き、個人情報を第三者に販売・提供しません。',
    '本サービスは、データベース・認証にSupabase、ホスティングにVercel、メール送信にBrevoを利用しています。これらの事業者のサーバーで情報が処理される場合があります。',
  ]],
  ['4. Cookie等', [
    'ログイン状態の維持のためにCookieを使用します。ブラウザの設定でCookieを無効にした場合、ログインが必要な機能が利用できなくなることがあります。',
  ]],
  ['5. 情報の管理と削除', [
    '運営は、取得した情報の漏えい、滅失、毀損の防止に努めます。',
    '登録確認が完了しなかったアカウントは、一定時間後に自動削除される場合があります。アカウントや投稿の削除をご希望の場合は、運営までお問い合わせください。',
  ]],
  ['6. プライバシーポリシーの変更', [
    '運営は、必要に応じて本ポリシーを変更できるものとします。変更後のポリシーは、本サービス上に表示した時点より効力を生じるものとします。',
  ]],
];

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-md px-4 pb-28 pt-6">
      <p className="text-[11px] font-bold tracking-widest text-[var(--tashikani-red)]">RENGE</p>
      <h1 className="mt-1 text-2xl font-bold text-[var(--renge-ink)]">プライバシーポリシー</h1>
      <div className="mt-5 space-y-5">
        {sections.map(([title, paragraphs]) => (
          <section key={title} className="rounded-2xl border border-[var(--renge-border)] bg-white p-4">
            <h2 className="text-sm font-bold text-[var(--renge-ink)]">{title}</h2>
            {paragraphs.map((p) => (
              <p key={p} className="mt-2 text-xs leading-relaxed text-[var(--renge-ink)]">{p}</p>
            ))}
          </section>
        ))}
      </div>
      <p className="mt-5 text-[11px] text-[var(--renge-muted)]">制定日：2026年12月24日</p>
      <p className="mt-3 text-xs">
        <Link href="/terms" className="font-bold text-[var(--tashikani-red-dark)] underline">利用規約</Link>
        <span className="mx-2 text-[var(--renge-muted)]">|</span>
        <Link href="/" className="font-bold text-[var(--tashikani-red-dark)] underline">ホームへ戻る</Link>
      </p>
    </main>
  );
}
