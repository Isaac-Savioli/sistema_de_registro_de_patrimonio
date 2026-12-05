"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

interface Props {
  href: string;
  /** Prefixos de rota que também marcam o link como ativo. */
  prefixos?: string[];
  children: ReactNode;
}

export default function NavLink({ href, prefixos = [], children }: Props) {
  const caminho = usePathname();
  const ativo =
    caminho === href || prefixos.some((prefixo) => caminho.startsWith(prefixo));

  return (
    <Link href={href} className="navbar-link" aria-current={ativo ? "page" : undefined}>
      {children}
    </Link>
  );
}
