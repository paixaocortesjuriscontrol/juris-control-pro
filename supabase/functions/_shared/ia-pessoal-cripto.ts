// Cifragem da chave de IA pessoal (AES-GCM 256, IV aleatório por gravação).
// O segredo vem de IA_PESSOAL_ENCRYPTION_KEY e nunca sai do servidor.

const PREFIXO = "v1:";

async function chaveAes(segredo: string): Promise<CryptoKey> {
  const resumo = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(segredo));
  return crypto.subtle.importKey("raw", resumo, "AES-GCM", false, ["encrypt", "decrypt"]);
}

function paraBase64(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function deBase64(texto: string): Uint8Array {
  const s = atob(texto);
  const bytes = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
  return bytes;
}

export function segredoIaPessoal(): string {
  const segredo = Deno.env.get("IA_PESSOAL_ENCRYPTION_KEY") ?? "";
  if (segredo.length < 32) throw new Error("IA_PESSOAL_ENCRYPTION_KEY não configurada");
  return segredo;
}

export async function cifrarChaveIa(chave: string, segredo = segredoIaPessoal()): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cifrado = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await chaveAes(segredo), new TextEncoder().encode(chave)),
  );
  const junto = new Uint8Array(iv.length + cifrado.length);
  junto.set(iv);
  junto.set(cifrado, iv.length);
  return PREFIXO + paraBase64(junto);
}

export async function decifrarChaveIa(cifrada: string, segredo = segredoIaPessoal()): Promise<string> {
  if (!cifrada.startsWith(PREFIXO)) throw new Error("formato de chave desconhecido");
  const junto = deBase64(cifrada.slice(PREFIXO.length));
  const claro = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: junto.slice(0, 12) },
    await chaveAes(segredo),
    junto.slice(12),
  );
  return new TextDecoder().decode(claro);
}
