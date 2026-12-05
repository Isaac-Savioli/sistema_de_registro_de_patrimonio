import { percentual } from "@/lib/formatacao";

interface Props {
  valor: number;
  total: number;
  rotulo: string;
}

export default function Progresso({ valor, total, rotulo }: Props) {
  const porcentagem = percentual(valor, total);

  return (
    <div
      className="progresso"
      role="progressbar"
      aria-label={rotulo}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={valor}
      aria-valuetext={`${valor} de ${total} (${porcentagem}%)`}
    >
      <div
        className={`progresso-barra${porcentagem === 100 ? " completo" : ""}`}
        style={{ width: `${porcentagem}%` }}
      />
    </div>
  );
}
