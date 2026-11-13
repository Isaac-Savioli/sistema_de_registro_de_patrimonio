import "@/app/globals.css";

export default function Footer() {
    return (
        <footer className="footer">
            <div className="footer-container">
                <span>
                    © <span suppressHydrationWarning>
                        {new Date().getFullYear()}
                    </span>{" "}
                    Sistema de Verificação de Patrimônio
                </span>

                <span className="footer-credit">
                    Desenvolvido por Isaac Savioli
                </span>
            </div>
        </footer>
    );
}