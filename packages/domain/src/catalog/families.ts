import type { FamilyDefinition, FamilyDefaults } from '../types';

const d = (o: Partial<FamilyDefaults> & Pick<FamilyDefaults, 'widthMm' | 'heightMm' | 'depthMm'>): FamilyDefaults => ({
  front: 'doors',
  doorCount: null,
  drawerCount: 0,
  shelvesPerBay: 1,
  baseType: 'none',
  baseHeightMm: 0,
  mount: 'floor',
  shelfLoadKgM2: 30,
  ...o,
});

/**
 * Catálogo de familias. Basado en 03_DATOS/familias.json y en las plantillas del prototipo HTML.
 * El UI no tiene casos hardcodeados: todo sale de esta lista y del motor por estrategia.
 */
export const FAMILIES: FamilyDefinition[] = [
  {
    id: 'kitchen_base', name: 'Gabinete bajo de cocina', category: 'kitchen', geometryStrategy: 'box', status: 'verified_vertical',
    description: 'Caja con costados completos, tapa y piso entre costados, respaldo sobrepuesto y frentes sobrepuestos. Patas niveladoras.',
    defaults: d({ shelfLoadKgM2: 30, widthMm: 800, heightMm: 720, depthMm: 580, baseType: 'levelers', baseHeightMm: 100 }),
    pendingRules: ['La cubierta (granito/cuarzo/laminado) no forma parte del despiece de tablero.'],
  },
  {
    id: 'kitchen_base_drawer', name: 'Bajo de cocina con cajón', category: 'kitchen', geometryStrategy: 'box', status: 'configurable_base_template',
    description: 'Gabinete bajo con un cajón pequeño arriba, travesaño fijo y puertas abajo.',
    defaults: d({ shelfLoadKgM2: 30, widthMm: 800, heightMm: 720, depthMm: 580, front: 'drawer_doors', drawerCount: 1, baseType: 'levelers', baseHeightMm: 100 }),
    pendingRules: ['La cubierta no forma parte del despiece de tablero.'],
  },
  {
    id: 'kitchen_wall', name: 'Gabinete aéreo', category: 'kitchen', geometryStrategy: 'box', status: 'configurable_base_template',
    description: 'Caja colgada a muro. Requiere sistema de colgado y cálculo de anclaje.',
    defaults: d({ shelfLoadKgM2: 30, widthMm: 800, heightMm: 700, depthMm: 350, mount: 'wall' }),
    pendingRules: ['Colgadores regulables y su mecanizado dependen de la ficha del fabricante.'],
  },
  {
    id: 'pantry', name: 'Alacena vertical', category: 'kitchen', geometryStrategy: 'box', status: 'configurable_base_template',
    description: 'Mueble alto de almacenamiento con entrepaños regulables.',
    defaults: d({ shelfLoadKgM2: 40, widthMm: 600, heightMm: 2100, depthMm: 580, shelvesPerBay: 4, baseType: 'levelers', baseHeightMm: 100 }),
    pendingRules: ['Puertas altas: definir número de bisagras con tabla del fabricante y peso real.'],
  },
  {
    id: 'kitchen_island', name: 'Isla de cocina', category: 'kitchen', geometryStrategy: 'composite', status: 'template_requires_engine_validation',
    description: 'Composición de módulos bajos espalda con espalda; se aproxima como caja.',
    defaults: d({ shelfLoadKgM2: 30, widthMm: 1600, heightMm: 720, depthMm: 900, baseType: 'plinth', baseHeightMm: 100 }),
    pendingRules: ['Motor de composición espalda-con-espalda, paneles de remate y voladizo de cubierta pendientes.'],
  },
  {
    id: 'wardrobe', name: 'Clóset / armario', category: 'bedroom', geometryStrategy: 'wardrobe', status: 'verified_vertical',
    description: 'Caja alta con divisores por luz libre, maletero, tubo de colgar por hueco y anclaje antivuelco.',
    defaults: d({ shelfLoadKgM2: 25, widthMm: 1200, heightMm: 2200, depthMm: 600, shelvesPerBay: 1, baseType: 'plinth', baseHeightMm: 80 }),
    pendingRules: [],
  },
  {
    id: 'walkin', name: 'Vestidor', category: 'bedroom', geometryStrategy: 'composite', status: 'template_requires_engine_validation',
    description: 'Sistema abierto de torres y entrepaños; se aproxima como clóset abierto.',
    defaults: d({ shelfLoadKgM2: 25, widthMm: 1800, heightMm: 2200, depthMm: 550, front: 'open', shelvesPerBay: 3, baseType: 'plinth', baseHeightMm: 80 }),
    pendingRules: ['Composición en L/U y esquineros pendientes.'],
  },
  {
    id: 'dresser', name: 'Cómoda', category: 'bedroom', geometryStrategy: 'box', status: 'configurable_base_template',
    description: 'Caja con frentes de cajón graduados (más chicos arriba). Sin corredera elegida se usa la genérica para calcular las cajas.',
    defaults: d({ widthMm: 900, heightMm: 900, depthMm: 500, front: 'drawers', drawerCount: 4, drawerLayout: 'graduated', shelvesPerBay: 0, baseType: 'plinth', baseHeightMm: 60 }),
    pendingRules: ['Anclaje antivuelco recomendado para cómodas; validar con fabricante del herraje.'],
  },
  {
    id: 'nightstand', name: 'Buró', category: 'bedroom', geometryStrategy: 'box', status: 'configurable_base_template',
    description: 'Caja pequeña con 1–3 cajones.',
    defaults: d({ widthMm: 500, heightMm: 550, depthMm: 400, front: 'drawers', drawerCount: 2, shelvesPerBay: 0, baseType: 'plinth', baseHeightMm: 60, power: { outlets: 1, usb: true, grommets: 0 } }),
    pendingRules: [],
  },
  {
    id: 'floating_drawer', name: 'Cajón flotante', category: 'bedroom', geometryStrategy: 'box', status: 'configurable_base_template',
    description: 'Cajón colgado a muro sin patas (buró flotante, repisa con cajón, recibidor). Requiere anclaje según el muro.',
    defaults: d({ widthMm: 600, heightMm: 180, depthMm: 350, front: 'drawers', drawerCount: 1, shelvesPerBay: 0, mount: 'wall', shelfLoadKgM2: 20 }),
    pendingRules: ['Colgadores o riel oculto según el muro; validar carga con el cajón lleno.'],
  },
  // Peinadores: cajón bajo cubierta + espejo; cuatro estilos modernos.
  {
    id: 'vanity_floating', name: 'Peinador minimalista flotante', category: 'bedroom', geometryStrategy: 'box', status: 'configurable_base_template',
    description: 'Cajón a muro sin patas, cubierta a 76 cm y espejo con luz LED trasera. Contacto con USB para secadora y cargadores.',
    defaults: d({ widthMm: 1000, heightMm: 200, depthMm: 420, front: 'drawers', drawerCount: 1, shelvesPerBay: 0, mount: 'wall', elevationMm: 560, shelfLoadKgM2: 20, finishId: 'blanco',
      mirror: { enabled: true, widthMm: 800, heightMm: 700, gapMm: 250, light: 'backlit' }, power: { outlets: 1, usb: true, grommets: 0 } }),
    pendingRules: ['Anclaje a muro según el tipo de muro; validar carga con el cajón lleno.'],
  },
  {
    id: 'vanity_nordic', name: 'Peinador nórdico', category: 'bedroom', geometryStrategy: 'box', status: 'configurable_base_template',
    description: 'Cajón sobre patas de madera, acabado roble y espejo sencillo.',
    defaults: d({ widthMm: 1000, heightMm: 180, depthMm: 420, front: 'drawers', drawerCount: 1, shelvesPerBay: 0, baseType: 'legs', baseHeightMm: 580, shelfLoadKgM2: 20, finishId: 'roble',
      mirror: { enabled: true, widthMm: 700, heightMm: 800, gapMm: 200, light: 'none' }, power: { outlets: 1, usb: true, grommets: 0 } }),
    pendingRules: [],
  },
  {
    id: 'vanity_industrial', name: 'Peinador industrial', category: 'bedroom', geometryStrategy: 'box', status: 'configurable_base_template',
    description: 'Cajón en nogal sobre bastidor de PTR negro y espejo amplio.',
    defaults: d({ widthMm: 1100, heightMm: 180, depthMm: 450, front: 'drawers', drawerCount: 1, shelvesPerBay: 0, baseType: 'steel_frame', baseHeightMm: 580, shelfLoadKgM2: 20, finishId: 'nogal', steelFinish: 'powder_coating',
      mirror: { enabled: true, widthMm: 900, heightMm: 750, gapMm: 200, light: 'none' }, power: { outlets: 1, usb: true, grommets: 0 } }),
    pendingRules: ['Bastidor de PTR: validar cargas y soldadura.'],
  },
  {
    id: 'vanity_hollywood', name: 'Peinador Hollywood', category: 'bedroom', geometryStrategy: 'box', status: 'configurable_base_template',
    description: 'Cajón blanco sobre patas y espejo con focos alrededor, como camerino.',
    defaults: d({ widthMm: 1100, heightMm: 200, depthMm: 450, front: 'drawers', drawerCount: 1, shelvesPerBay: 0, baseType: 'legs', baseHeightMm: 560, shelfLoadKgM2: 20, finishId: 'blanco',
      mirror: { enabled: true, widthMm: 900, heightMm: 800, gapMm: 150, light: 'hollywood' }, power: { outlets: 1, usb: true, grommets: 0 } }),
    pendingRules: ['Focos a 127 V: instalación por electricista, con apagador.'],
  },
  // Ahorra espacio: frentes abatibles que se cierran contra el muro.
  {
    id: 'fold_desk', name: 'Escritorio abatible de pared', category: 'space', geometryStrategy: 'box', status: 'configurable_base_template',
    description: 'Gabinete delgado a muro con repisas; el frente baja con compases y queda como escritorio a 75 cm. Cerrado ocupa 30 cm.',
    defaults: d({ widthMm: 900, heightMm: 720, depthMm: 300, front: 'fold_down', foldKind: 'desk', shelvesPerBay: 1, mount: 'wall', elevationMm: 730, shelfLoadKgM2: 20,
      power: { outlets: 1, usb: true, grommets: 0 } }),
    pendingRules: ['Compases con capacidad para el peso del frente + 15 kg de uso; anclaje a muro validado.'],
  },
  {
    id: 'fold_bed', name: 'Cama abatible individual', category: 'space', geometryStrategy: 'box', status: 'template_requires_engine_validation',
    description: 'Mueble de piso con base de cama que baja con mecanismo de pistones y patas abatibles. Cerrado ocupa 45 cm; abierto, la cama completa.',
    defaults: d({ widthMm: 1040, heightMm: 2000, depthMm: 450, front: 'fold_down', foldKind: 'bed', shelvesPerBay: 0, baseType: 'plinth', baseHeightMm: 60, shelfLoadKgM2: 30, finishId: 'blanco' }),
    pendingRules: ['Mecanismo certificado para el peso de colchón y base; anclaje a muro obligatorio; colchón máx. 20 cm.'],
  },
  {
    id: 'fold_table', name: 'Mesa abatible de pared', category: 'space', geometryStrategy: 'box', status: 'configurable_base_template',
    description: 'Marco delgado a muro; la cubierta baja con escuadras abatibles y queda como mesa o barra. Cerrado ocupa 14 cm.',
    defaults: d({ widthMm: 800, heightMm: 700, depthMm: 140, front: 'fold_down', foldKind: 'table', shelvesPerBay: 0, mount: 'wall', elevationMm: 720, shelfLoadKgM2: 20 }),
    pendingRules: ['Escuadras abatibles con capacidad declarada; anclaje a muro validado.'],
  },
  {
    id: 'desk', name: 'Escritorio', category: 'office', geometryStrategy: 'desk', status: 'verified_vertical',
    description: 'Cubierta, costados tipo panel y faldón; o cubierta sobre bastidor de PTR (requiere validación de cargas).',
    defaults: d({ shelfLoadKgM2: 30, widthMm: 1400, heightMm: 750, depthMm: 600, front: 'open', shelvesPerBay: 0, power: { outlets: 1, usb: true, grommets: 1 } }),
    pendingRules: [],
  },
  {
    id: 'credenza', name: 'Credenza / aparador', category: 'office', geometryStrategy: 'box', status: 'configurable_base_template',
    description: 'Caja baja ancha con puertas.',
    defaults: d({ shelfLoadKgM2: 30, widthMm: 1600, heightMm: 750, depthMm: 450, shelvesPerBay: 1, baseType: 'plinth', baseHeightMm: 60 }),
    pendingRules: [],
  },
  {
    id: 'filing_cabinet', name: 'Archivero modular', category: 'office', geometryStrategy: 'box', status: 'configurable_base_template',
    description: 'Caja con cajones de archivo; requiere correderas de extensión total para carga de archivo.',
    defaults: d({ shelfLoadKgM2: 30, widthMm: 500, heightMm: 1000, depthMm: 550, front: 'drawers', drawerCount: 3, shelvesPerBay: 0 }),
    pendingRules: ['Herraje de folder colgante y bloqueo antivuelco por cajón pendientes.'],
  },
  {
    id: 'tv_console', name: 'Mueble de TV', category: 'living', geometryStrategy: 'box', status: 'configurable_base_template',
    description: 'Caja baja abierta o con puertas; versión flotante requiere anclaje calculado.',
    defaults: d({ shelfLoadKgM2: 30, widthMm: 1600, heightMm: 500, depthMm: 400, front: 'open', shelvesPerBay: 1, power: { outlets: 1, usb: false, grommets: 2 } }),
    pendingRules: ['Pasacables y ventilación de equipos pendientes.'],
  },
  {
    id: 'bookcase', name: 'Librero', category: 'living', geometryStrategy: 'box', status: 'configurable_base_template',
    description: 'Caja alta abierta con entrepaños; anclaje antivuelco.',
    defaults: d({ shelfLoadKgM2: 80, widthMm: 900, heightMm: 2000, depthMm: 350, front: 'open', shelvesPerBay: 5, baseType: 'plinth', baseHeightMm: 60 }),
    pendingRules: ['Carga de libros: validar luz libre y flecha de entrepaño con el espesor real.'],
  },
  {
    id: 'bath_vanity', name: 'Gabinete de baño', category: 'bath', geometryStrategy: 'box', status: 'configurable_base_template',
    description: 'Caja con puertas; usar tablero resistente a humedad (RH).',
    defaults: d({ shelfLoadKgM2: 25, widthMm: 800, heightMm: 650, depthMm: 480, mount: 'wall' }),
    pendingRules: ['Recortes para sifón y lavabo no se calculan.', 'Usar tablero RH; el catálogo de material lo debe confirmar.'],
  },
  {
    id: 'laundry', name: 'Mueble de lavandería', category: 'service', geometryStrategy: 'box', status: 'configurable_base_template',
    description: 'Caja alta con puertas para servicio.',
    defaults: d({ shelfLoadKgM2: 40, widthMm: 800, heightMm: 1800, depthMm: 550, shelvesPerBay: 3, baseType: 'levelers', baseHeightMm: 100 }),
    pendingRules: ['Humedad y productos químicos: validar material y cantos.'],
  },
  {
    id: 'shoe_cabinet', name: 'Zapatera', category: 'service', geometryStrategy: 'box', status: 'configurable_base_template',
    description: 'Caja con entrepaños poco profundos.',
    defaults: d({ shelfLoadKgM2: 25, widthMm: 800, heightMm: 1200, depthMm: 350, shelvesPerBay: 4, baseType: 'plinth', baseHeightMm: 60 }),
    pendingRules: ['Entrepaños inclinados y ventilación pendientes.'],
  },
  {
    id: 'display', name: 'Exhibidor comercial', category: 'commercial', geometryStrategy: 'composite', status: 'template_requires_engine_validation',
    description: 'Exhibidor abierto; se aproxima como caja abierta.',
    defaults: d({ shelfLoadKgM2: 40, widthMm: 1200, heightMm: 1800, depthMm: 450, front: 'open', shelvesPerBay: 4, baseType: 'plinth', baseHeightMm: 80 }),
    pendingRules: ['Iluminación, vidrio y cargas comerciales pendientes.'],
  },
  {
    id: 'counter', name: 'Mostrador', category: 'commercial', geometryStrategy: 'composite', status: 'template_requires_engine_validation',
    description: 'Mostrador; se aproxima como caja con frente cerrado.',
    defaults: d({ shelfLoadKgM2: 40, widthMm: 1800, heightMm: 1050, depthMm: 600, front: 'open', shelvesPerBay: 1, baseType: 'plinth', baseHeightMm: 100 }),
    pendingRules: ['Panel frontal decorativo, cubierta en voladizo y uso intensivo pendientes.'],
  },
  {
    id: 'custom', name: 'Personalizado', category: 'custom', geometryStrategy: 'composite', status: 'template_requires_engine_validation',
    description: 'Composición libre basada en la caja genérica.',
    defaults: d({ shelfLoadKgM2: 30, widthMm: 800, heightMm: 800, depthMm: 450, front: 'open' }),
    pendingRules: ['Cualquier regla no expresada por la caja genérica debe validarse manualmente.'],
  },
];

export const CATEGORY_LABELS: Record<FamilyDefinition['category'], string> = {
  kitchen: 'Cocina', bedroom: 'Recámara', office: 'Oficina', living: 'Sala', bath: 'Baño', service: 'Servicios', commercial: 'Comercial', space: 'Ahorra espacio', walls: 'Revestimientos', custom: 'A medida',
};

export const FAMILY_STATUS_LABELS: Record<FamilyDefinition['status'], string> = {
  verified_vertical: 'Implementación verificada con pruebas',
  configurable_base_template: 'Plantilla configurable (motor de caja genérico)',
  template_requires_engine_validation: 'Plantilla aproximada: requiere motor específico',
};
