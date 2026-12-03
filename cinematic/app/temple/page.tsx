import type { Metadata } from 'next';
import TempleExplorer from '@/components/temple/TempleExplorer';

export const metadata: Metadata = {
  title: 'Mandala — An architectural study',
  description: 'An interactive study of the supplied Mandala temple model.',
};

export default function TemplePage() {
  return <TempleExplorer />;
}
