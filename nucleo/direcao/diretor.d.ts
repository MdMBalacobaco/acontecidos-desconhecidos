export type Fase = { preparo: number; k: number; contato: boolean; recupera: number; viva: boolean };
export type AcaoT = { who: string; do: string; object?: string; hand?: "D" | "E"; t: number; ate: number; curve: string; priority: number; hold?: boolean; amp?: number; beat: string; [k: string]: unknown };
export type CorteT = { shot: string; target?: string | string[]; move: string; t: number; ate: number; i: number; why: string; [k: string]: unknown };
export type Olhar = { alvo: string; olho: number; cabeca: number };
export type Diretor = {
  fim: number; tempo: "narracao" | "estimado"; beats: { beat_id: string; start: number; end: number; text?: string; palavras: { w: string; t0: number; t1: number }[] }[];
  acoes: AcaoT[]; olhares: { who: string; target: string; t: number; ate: number }[]; reacoes: { who: string; role: string; t: number; force?: number }[]; cortes: CorteT[];
  estados: { t: number; quem: string; est: string }[]; efeitos: { do: string; t: number; dur?: number; [k: string]: unknown }[]; rostos: Record<string, { t: number; exp: string; dur: number; w: number }[]>;
  palavra: (beat: string, w: string, n?: number) => number; agindo: (quem: string, t: number) => ({ a: AcaoT } & Fase)[]; acao: (quem: string, nome: string, t: number) => { a: AcaoT | null } & Fase;
  rosto: (quem: string, t: number) => { de: string | null; para: string | null; kOlho: number; kBoca: number; w: number }; olhar: (quem: string, t: number) => Olhar[]; pisca: (quem: string, t: number, evita?: [number, number][]) => number;
  vivo: (quem: string, t: number) => { resp: number; peso: number; cab: number }; tranco: (quem: string, t: number) => number; estado: (quem: string, t: number) => { de: string | null; para: string | null; k: number; d?: number };
};
declare const DIRETOR: {
  versao: string; compilar: (plano: unknown, o?: { palavras?: { w: string; t0: number; t1: number }[] | null; fps?: number; pps?: number; relogio?: { id: string; t0: number; t1: number }[] | null; inicio?: number }) => Diretor;
  ik2: (a: number, b: number, d: number) => { d: number; alcanca: boolean; ombro: number; dobra: number }; distancia: (caixa: { larg?: number; alt: number }, fov: number, aspecto?: number, ocupa?: number) => number;
  seguir: <T extends number | number[]>(alvo: (t: number) => T, t: number, t0?: number, tau?: number) => T; mola: (d: number, tau: number, w: number) => number; suave: (a: number, b: number, t: number) => number;
  sorte: (...s: (string | number)[]) => number; CURVA: Record<string, (u: number) => number>;
};
export default DIRETOR;
