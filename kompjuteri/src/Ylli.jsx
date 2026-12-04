// YLLI BLU — ruan ose heq këngën që luan (si te Libraria, V6.127.0).
import { Star } from 'lucide-react';

export default function Ylli({ ruajtur, onClick, madhesia = 18, titull, dekor = false }) {
  if (dekor) return <span className="ylli" aria-hidden="true"><Star size={madhesia} fill="currentColor" /></span>;
  return (
    <button
      type="button"
      className={'ylli' + (ruajtur ? ' plot' : '')}
      onClick={onClick}
      aria-pressed={ruajtur ? 'true' : 'false'}
      aria-label={titull || (ruajtur ? 'Hiqe nga të ruajturat' : 'Ruaje këngën')}
      title={titull || (ruajtur ? 'Hiqe nga të ruajturat' : 'Ruaje këngën')}
    >
      <Star size={madhesia} fill={ruajtur ? 'currentColor' : 'none'} />
    </button>
  );
}
