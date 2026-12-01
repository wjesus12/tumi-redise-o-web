// Accesorios Invicta: se pueden agregar al carrito (no van al probador ni al catálogo de relojes).
// precio = precio de venta; precioLista = precio tachado definido por el dueño.
export const ACCESORIOS = [
  { id: 'estuche-dc8rt-skcblk', ref: 'DC8RT-SKCBLK', nombre: 'Estuche Dive Impact 8 relojes · Racing Team', precio: 299, precioLista: 349, imagen: 'img/accesorios/estuche-dc8rt-skcblk.webp',
    descripcion: 'Maletín rígido Invicta Racing Team para 8 relojes: resistente a golpes y agua, con asa y cierres de seguridad. Ideal para coleccionistas y viajes.' },
  { id: 'estuche-dc8blk', ref: 'DC8BLK', nombre: 'Estuche Dive Impact 8 relojes · Negro', precio: 259, precioLista: 299, imagen: 'img/accesorios/estuche-dc8blk.webp',
    descripcion: 'El clásico maletín Invicta negro para 8 relojes, con interior acolchado y espuma protectora. Guarda tu colección con estilo.' },
  { id: 'winder-ipm546', ref: 'IPM546', nombre: 'Winder 1 reloj · Negro', precio: 169, precioLista: 209, imagen: 'img/accesorios/winder-ipm546.webp',
    descripcion: 'Rotor que mantiene en marcha tu reloj automático cuando no lo usas: siempre a la hora y listo para salir.' },
].map(a => ({ ...a, linea: 'Accesorio', categoria: 'accesorio', movimiento: '', bf: 0, stock: 1, etiquetas: [], outfits: [], visual: {}, specs: {} }));
