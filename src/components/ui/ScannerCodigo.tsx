"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Flashlight, FlashlightOff, LoaderCircle } from "lucide-react";
import Modal from "./Modal";
import { mensagemErroCamera, obterDetector } from "@/lib/leitor-codigos";

interface Props {
  titulo?: string;
  onLido: (valor: string) => void;
  onFechar: () => void;
}

type Estado =
  | { tipo: "iniciando" }
  | { tipo: "lendo" }
  | { tipo: "erro"; mensagem: string };

const INTERVALO_LEITURA_MS = 120;

/** Lê código de barras ou QR Code pela câmera traseira do dispositivo. */
export default function ScannerCodigo({
  titulo = "Ler código",
  onLido,
  onFechar,
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const trilhaRef = useRef<MediaStreamTrack | null>(null);
  const [estado, setEstado] = useState<Estado>({ tipo: "iniciando" });
  const [lanternaDisponivel, setLanternaDisponivel] = useState(false);
  const [lanternaLigada, setLanternaLigada] = useState(false);

  const aoLer = useEffectEvent((valor: string) => {
    navigator.vibrate?.(60);
    onLido(valor);
  });

  useEffect(() => {
    let ativo = true;
    let stream: MediaStream | null = null;
    let temporizador: number | undefined;

    async function iniciar() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new DOMException("Câmera indisponível", "NotSupportedError");
        }

        const [detector, midia] = await Promise.all([
          obterDetector(),
          navigator.mediaDevices.getUserMedia({
            audio: false,
            video: {
              facingMode: { ideal: "environment" },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
          }),
        ]);

        stream = midia;
        const video = videoRef.current;

        if (!ativo || !video) return;

        video.srcObject = midia;
        await video.play();

        const [trilha] = midia.getVideoTracks();
        const capacidades = trilha?.getCapabilities?.() as { torch?: boolean } | undefined;
        trilhaRef.current = trilha ?? null;
        setLanternaDisponivel(Boolean(capacidades?.torch));
        setEstado({ tipo: "lendo" });

        const ler = async () => {
          if (!ativo) return;

          try {
            if (video.readyState >= video.HAVE_ENOUGH_DATA) {
              const [codigo] = await detector.detect(video);
              const valor = codigo?.rawValue.trim();

              if (valor && ativo) {
                aoLer(valor);
                return;
              }
            }
          } catch {
            // Quadro ilegível: tenta o próximo.
          }

          temporizador = window.setTimeout(ler, INTERVALO_LEITURA_MS);
        };

        ler();
      } catch (error) {
        if (ativo) setEstado({ tipo: "erro", mensagem: mensagemErroCamera(error) });
      }
    }

    iniciar();

    return () => {
      ativo = false;
      window.clearTimeout(temporizador);
      stream?.getTracks().forEach((trilha) => trilha.stop());
    };
  }, []);

  async function alternarLanterna() {
    const trilha = trilhaRef.current;
    if (!trilha) return;

    try {
      await trilha.applyConstraints({
        advanced: [{ torch: !lanternaLigada } as MediaTrackConstraintSet],
      });
      setLanternaLigada((ligada) => !ligada);
    } catch {
      setLanternaDisponivel(false);
    }
  }

  return (
    <Modal
      tamanho="sm"
      rotulo="Câmera"
      titulo={titulo}
      descricao="Aponte para o código de barras ou QR Code da etiqueta."
      onFechar={onFechar}
      rodape={
        <>
          {lanternaDisponivel && (
            <button
              type="button"
              className="btn btn-secundario"
              onClick={alternarLanterna}
              aria-pressed={lanternaLigada}
            >
              {lanternaLigada ? <FlashlightOff size={16} /> : <Flashlight size={16} />}
              {lanternaLigada ? "Desligar lanterna" : "Lanterna"}
            </button>
          )}
          <button type="button" className="btn btn-secundario" onClick={onFechar}>
            Digitar manualmente
          </button>
        </>
      }
    >
      {estado.tipo === "erro" ? (
        <p className="alerta alerta-erro" role="alert">
          {estado.mensagem}
        </p>
      ) : (
        <div className="scanner" data-estado={estado.tipo}>
          <video ref={videoRef} className="scanner-video" muted playsInline />
          <div className="scanner-mira" aria-hidden />

          {estado.tipo === "iniciando" && (
            <div className="scanner-status" role="status">
              <LoaderCircle size={20} className="girando" aria-hidden />
              Iniciando câmera…
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
