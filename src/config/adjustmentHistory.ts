/**
 * Limite de eventos guardados no histórico de ajustes. O histórico fica no
 * localStorage do navegador (em torno de 5 MB no total); 5.000 eventos ocupam
 * perto de 1 MB, deixando folga para os ajustes e a base de lojas. Ao atingir
 * o limite, os ajustes ficam bloqueados até o histórico ser exportado e
 * esvaziado — nenhum evento é descartado em silêncio.
 */
export const HISTORY_MAX_EVENTS = 5000

/** Fração do limite a partir da qual as telas avisam que o histórico está perto de encher. */
export const HISTORY_WARNING_RATIO = 0.8

/**
 * Alterações seguidas do mesmo autor na mesma Cidade + Categoria dentro desta
 * janela viram um único evento — o ajuste individual grava a cada tecla, e
 * digitar "12.5" não deve gerar quatro linhas no histórico.
 */
export const HISTORY_MERGE_WINDOW_MS = 5 * 60 * 1000
