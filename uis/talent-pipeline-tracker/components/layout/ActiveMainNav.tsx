'use client';

import { usePathname } from 'next/navigation';
import { MainNav } from './MainNav';

/** Versión cliente de la navegación que sabe en qué ruta está el usuario. */
export const ActiveMainNav = () => <MainNav activePath={usePathname()} />;
