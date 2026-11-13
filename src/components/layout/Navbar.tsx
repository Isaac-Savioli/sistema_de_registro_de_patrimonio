import "@/app/globals.css";
import Link from "next/link";
import { Boxes } from "lucide-react";

const navLinks = [
    {
        label: "Início", href: "/",
    },
    {
        label: "Inventários", href: "/inventarios",
    },
];

export default function Navbar() {
    return (
        <header className="navbar">
            <div className="navbar-container">
                <Link href="/" className="navbar-logo">
                    <Boxes size={23} strokeWidth={2} />
                    <span>Patrimônio</span>
                </Link>

                <nav className="navbar-links">
                    {navLinks.map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            className="navbar-link"
                        >
                            {link.label}
                        </Link>
                    ))}
                </nav>
            </div>
        </header>
    );
}
