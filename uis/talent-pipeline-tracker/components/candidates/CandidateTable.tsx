import Link from 'next/link';
import { formatDate } from '@/lib/format';
import type { Candidate } from '@/types/candidate';
import { StageLabel, StatusBadge } from './StatusBadge';

interface CandidateTableProps {
  candidates: Candidate[];
  /** Query string actual del listado, para que la ficha pueda volver a esta misma vista filtrada. */
  listQuery: string;
}

export const CandidateTable = ({ candidates, listQuery }: CandidateTableProps) => {
  const detailHref = (id: string) =>
    listQuery ? `/candidates/${id}?back=${encodeURIComponent(listQuery)}` : `/candidates/${id}`;

  return (
    <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-steel/30">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="bg-cloud text-xs uppercase tracking-wide text-deep-ocean/70">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">Candidato/a</th>
            <th scope="col" className="px-4 py-3 font-medium">Puesto</th>
            <th scope="col" className="px-4 py-3 font-medium">Estado</th>
            <th scope="col" className="px-4 py-3 font-medium">Etapa</th>
            <th scope="col" className="px-4 py-3 font-medium">Candidatura</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-steel/20">
          {candidates.map((candidate) => (
            <tr key={candidate.id} className="transition-colors hover:bg-cloud/70">
              <td className="px-4 py-3">
                <Link href={detailHref(candidate.id)} className="font-medium text-midnight hover:text-signal hover:underline">
                  {candidate.full_name}
                </Link>
                <span className="block text-xs text-deep-ocean/60">{candidate.email}</span>
              </td>
              <td className="px-4 py-3 text-deep-ocean">{candidate.position}</td>
              <td className="px-4 py-3">
                <StatusBadge status={candidate.status} />
              </td>
              <td className="px-4 py-3">
                <StageLabel stage={candidate.stage} />
              </td>
              <td className="px-4 py-3 text-deep-ocean/70">{formatDate(candidate.applied_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
