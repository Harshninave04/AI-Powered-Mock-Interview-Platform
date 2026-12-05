import { Badge } from '@/components/ui/badge';
import { scoreTone } from '@/lib/utils';

export function ScoreBadge({ score, className }) {
  if (score == null) return null;
  return (
    <Badge variant={scoreTone(score)} className={`font-mono tabular-nums ${className ?? ''}`}>
      {score.toFixed(1)} / 10
    </Badge>
  );
}
