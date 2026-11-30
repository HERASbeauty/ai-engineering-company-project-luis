import Link from 'next/link';

const NAV_ITEMS = [
  { href: '/', label: 'Candidaturas' },
  { href: '/candidates/new', label: 'Nueva candidatura' },
];

/** Navegación principal. `activePath` resalta la sección actual cuando se conoce. */
export const MainNav = ({ activePath }: { activePath?: string }) => (
  <nav aria-label="Principal" className="flex gap-1 text-sm">
    {NAV_ITEMS.map((item) => {
      const isActive = activePath === item.href;
      return (
        <Link
          key={item.href}
          href={item.href}
          aria-current={isActive ? 'page' : undefined}
          className={`rounded-md px-3 py-2 transition-colors ${
            isActive ? 'bg-deep-ocean text-flow' : 'text-steel hover:bg-deep-ocean hover:text-white'
          }`}
        >
          {item.label}
        </Link>
      );
    })}
  </nav>
);
