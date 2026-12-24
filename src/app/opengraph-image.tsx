import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const alt = 'Renge｜みんなで作るここだけのデータベース';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image() {
  const sitSvg = await readFile(join(process.cwd(), 'public/tashikani/sit.svg'), 'utf-8');
  const sitSrc = `data:image/svg+xml;base64,${Buffer.from(sitSvg).toString('base64')}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#fdf0f3',
        }}
      >
        <img src={sitSrc} width={560} height={434} alt="" />
        <div style={{ fontSize: 92, fontWeight: 700, color: '#2b2426', marginTop: 8 }}>Renge</div>
      </div>
    ),
    { ...size }
  );
}
