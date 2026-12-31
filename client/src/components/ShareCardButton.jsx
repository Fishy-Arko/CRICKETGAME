import React, { useState } from 'react';
import { Share2, Download, Check } from 'lucide-react';

/**
 * Generates a crisp 1080x600 shareable Victory / Scorecard PNG poster
 * ready for WhatsApp, Discord, or native mobile share!
 */
export function ShareCardButton({ match }) {
  const [done, setDone] = useState(false);

  const handleShare = async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 600;
    const ctx = canvas.getContext('2d');

    // Deep royal classroom gradient background
    const bg = ctx.createLinearGradient(0, 0, 1080, 600);
    bg.addColorStop(0, '#143326');
    bg.addColorStop(0.55, '#0b1426');
    bg.addColorStop(1, '#2e1065');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 600);

    // Golden frame
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 10;
    ctx.strokeRect(24, 24, 1032, 552);

    // Title
    const emblem = localStorage.getItem('cricket_team_emblem') || '🦁';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 34px Arial, sans-serif';
    ctx.fillText(`${emblem}  CRICKET : CLASSROOM EDITION  ${emblem}`, 540, 88);

    // Result summary
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 48px Arial, sans-serif';
    ctx.fillText((match?.result?.summary || 'MATCH COMPLETE').slice(0, 38), 540, 165);

    // Team innings boxes
    const inns = (match?.inningsSummaries || []).filter(Boolean);
    inns.forEach((inn, idx) => {
      const bx = idx === 0 ? 110 : 580;
      ctx.fillStyle = 'rgba(255,255,255,0.09)';
      ctx.fillRect(bx, 220, 390, 165);
      ctx.strokeStyle = idx === 0 ? '#facc15' : '#38bdf8';
      ctx.lineWidth = 3;
      ctx.strokeRect(bx, 220, 390, 165);

      ctx.fillStyle = idx === 0 ? '#fde047' : '#7dd3fc';
      ctx.font = 'bold 28px Arial, sans-serif';
      ctx.fillText(inn.battingTeamName.slice(0, 18), bx + 195, 272);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 58px Arial, sans-serif';
      ctx.fillText(`${inn.runs}/${inn.wickets}`, bx + 195, 338);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 22px Arial, sans-serif';
      ctx.fillText(`(${inn.overs} ov)`, bx + 195, 368);
    });

    // MOTM Banner
    const mvp = match?.result?.mvp;
    ctx.fillStyle = 'rgba(250,204,21,0.18)';
    ctx.fillRect(210, 425, 660, 96);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.strokeRect(210, 425, 660, 96);

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.fillText('MAN OF THE MATCH', 540, 460);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 34px Arial, sans-serif';
    ctx.fillText(`${mvp?.name || '-'}  •  ${mvp?.stat || ''}`, 540, 502);

    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '18px Arial, sans-serif';
    ctx.fillText('Play live at cricketgame-3x6a.onrender.com', 540, 560);

    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], 'cricket-classroom-result.png', { type: 'image/png' });
      try {
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'Cricket: Classroom Edition',
            text: match?.result?.summary || 'Check out my Classroom Cricket win!',
            files: [file],
          });
          setDone(true);
          setTimeout(() => setDone(false), 2000);
          return;
        }
      } catch {}
      // Fallback download
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'cricket-classroom-result.png';
      a.click();
      URL.revokeObjectURL(url);
      setDone(true);
      setTimeout(() => setDone(false), 2000);
    }, 'image/png');
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      className="flex items-center justify-center gap-1.5 rounded-2xl border border-emerald-400/50 bg-emerald-600/30 py-2.5 px-3 text-xs font-extrabold text-emerald-200 transition hover:bg-emerald-600/45"
    >
      {done ? <Check className="h-4 w-4 text-emerald-300" /> : navigator.share ? <Share2 className="h-4 w-4" /> : <Download className="h-4 w-4" />}
      {done ? 'Shared!' : 'Share Card'}
    </button>
  );
}
