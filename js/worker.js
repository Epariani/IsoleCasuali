// Calcola l'isola fuori dal thread principale, così la pagina resta reattiva.
import { genera } from './isola.js';

self.onmessage = (e) => {
  const { id, param } = e.data;
  try {
    const r = genera(param, (fase) => self.postMessage({ id, fase }));
    const { h, z, rho, S, acqua, traccia } = r;
    self.postMessage({ id, risultato: r }, [h.buffer, z.buffer, rho.buffer, S.buffer,
      acqua.mare.buffer, acqua.lago.buffer, acqua.fiume.buffer, traccia.buffer]);
  } catch (err) {
    self.postMessage({ id, errore: String(err && err.message || err) });
  }
};
