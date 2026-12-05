import { Suspense } from "react";
import Link from "next/link";
import { Boxes } from "lucide-react";
import NavLink from "./NavLink";

const LINKS = [{ rotulo: "Inventários", href: "/", prefixos: ["/inventarios"] }];

export default function Navbar() {
  return (
    <header className="navbar">
      <div className="navbar-conteudo">
        <Link href="/" className="navbar-marca">
          <span className="navbar-logo" aria-hidden>
            <Boxes size={18} strokeWidth={2.2} />
          </span>
          Sistema de Patrimônio
        </Link>

        <nav aria-label="Principal">
          <ul className="navbar-links">
            {LINKS.map((link) => (
              <li key={link.href}>
                {/* Só o estado "ativo" depende da URL: o resto é estático. */}
                <Suspense
                  fallback={
                    <Link href={link.href} className="navbar-link">
                      {link.rotulo}
                    </Link>
                  }
                >
                  <NavLink href={link.href} prefixos={link.prefixos}>
                    {link.rotulo}
                  </NavLink>
                </Suspense>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
