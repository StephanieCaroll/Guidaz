
function tlv(id: string, valor: string): string {
  return id + String(valor.length).padStart(2, '0') + valor;
}

function crc16(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function textoSimples(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9 ]/g, '')
    .toUpperCase()
    .trim();
}

export interface DadosPix {
  chave: string;
  nome: string;
  cidade: string;
  valor: number;
  txid?: string;
}

export function gerarPixCopiaECola(d: DadosPix): string {
  const gui = tlv('00', 'br.gov.bcb.pix') + tlv('01', d.chave.trim());
  const txid = (d.txid ?? '').replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***';

  const semCrc =
    tlv('00', '01') +
    tlv('01', '11') +
    tlv('26', gui) +
    tlv('52', '0000') +
    tlv('53', '986') +
    tlv('54', d.valor.toFixed(2)) +
    tlv('58', 'BR') +
    tlv('59', textoSimples(d.nome).slice(0, 25) || 'RECEBEDOR') +
    tlv('60', textoSimples(d.cidade).slice(0, 15) || 'BRASIL') +
    tlv('62', tlv('05', txid)) +
    '6304';

  return semCrc + crc16(semCrc);
}
