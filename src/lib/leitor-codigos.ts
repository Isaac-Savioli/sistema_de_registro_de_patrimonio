import type {
  BarcodeDetector as BarcodeDetectorPonyfill,
  BarcodeFormat,
} from "barcode-detector/ponyfill";

export type Detector = Pick<BarcodeDetectorPonyfill, "detect">;

/** Formatos usados em etiquetas de patrimônio e números de série. */
const FORMATOS: BarcodeFormat[] = [
  "qr_code",
  "data_matrix",
  "code_128",
  "code_39",
  "code_93",
  "codabar",
  "itf",
  "ean_13",
  "ean_8",
  "upc_a",
  "upc_e",
];

let detectorPromise: Promise<Detector> | null = null;

/**
 * Usa a Barcode Detection API nativa quando disponível (Android/Chrome,
 * macOS) e, caso contrário, o ponyfill em WebAssembly (ZXing), carregado
 * sob demanda e servido de /wasm (copiado no postinstall).
 */
export function obterDetector(): Promise<Detector> {
  detectorPromise ??= criarDetector().catch((error) => {
    detectorPromise = null;
    throw error;
  });

  return detectorPromise;
}

async function criarDetector(): Promise<Detector> {
  const Nativo = (globalThis as { BarcodeDetector?: typeof BarcodeDetectorPonyfill })
    .BarcodeDetector;

  if (Nativo) {
    try {
      const suportados = await Nativo.getSupportedFormats();
      const formatos = FORMATOS.filter((formato) => suportados.includes(formato));

      if (formatos.includes("qr_code") && formatos.includes("code_128")) {
        return new Nativo({ formats: formatos });
      }
    } catch {
      // Implementação nativa indisponível: segue para o ponyfill.
    }
  }

  const { BarcodeDetector, prepareZXingModule } = await import(
    "barcode-detector/ponyfill"
  );

  prepareZXingModule({
    overrides: {
      locateFile: (caminho: string, prefixo: string) =>
        caminho.endsWith(".wasm") ? `/wasm/${caminho}` : prefixo + caminho,
    },
  });

  return new BarcodeDetector({ formats: FORMATOS });
}

export function mensagemErroCamera(error: unknown): string {
  if (typeof window !== "undefined" && !window.isSecureContext) {
    return "A câmera só funciona em conexão segura (HTTPS ou localhost).";
  }

  switch ((error as { name?: string })?.name) {
    case "NotAllowedError":
    case "SecurityError":
      return "Permissão da câmera negada. Libere o acesso nas configurações do navegador.";
    case "NotFoundError":
    case "OverconstrainedError":
      return "Nenhuma câmera foi encontrada neste dispositivo.";
    case "NotReadableError":
      return "A câmera está em uso por outro aplicativo.";
    case "NotSupportedError":
      return "Este navegador não permite acesso à câmera.";
    default:
      return "Não foi possível iniciar a câmera ou o leitor de códigos.";
  }
}
