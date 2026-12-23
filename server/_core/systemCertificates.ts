import tls from "node:tls";

/**
 * En développement, fait aussi confiance aux certificats reconnus par le système.
 * Un antivirus (Avast…) qui inspecte le HTTPS signe avec son propre certificat, installé dans Windows
 * mais inconnu de Node : sans cela, tous les appels externes échouent. La vérification reste active.
 */
type TlsStore = { getCACertificates?: (type: "default" | "system") => string[]; setDefaultCACertificates?: (certs: string[]) => void };
const store = tls as unknown as TlsStore;
if (process.env.NODE_ENV === "development" && store.getCACertificates && store.setDefaultCACertificates) {
  try {
    store.setDefaultCACertificates([...store.getCACertificates("default"), ...store.getCACertificates("system")]);
  } catch (error) {
    console.warn("[TLS] system certificates unavailable:", error instanceof Error ? error.message : error);
  }
}
