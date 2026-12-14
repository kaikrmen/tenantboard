import type { Role, Status } from '../shared/contract.js';
import type { Direction } from './board-state.js';

/**
 * Every sentence of the interface, in both languages. Spanish has the type of English, so a
 * missing line does not compile. Cards and board names are content and stay as written.
 */
const en = {
  title: 'tenantboard: a multi-tenant project board with row-level security and MCP',
  description:
    'Open your own flat in a shared building: a project board where PostgreSQL row-level security keeps tenants apart, and people and AI assistants work under the same rules.',
  language: 'Language',

  pickAKey: 'Pick a key to your own flat',
  intro:
    'tenantboard is a project board for people and AI assistants. Everyone who visits lives in the same database, like tenants in one building, and nobody can see through the walls. Your flat comes with sample cards and is cleared out after two hours.',
  keys: 'Keys',
  roles: { viewer: 'Viewer', editor: 'Editor', admin: 'Admin' } satisfies Record<Role, string>,
  roleCan: {
    viewer: 'Look at the boards. The server refuses every change.',
    editor: 'Add, edit and move cards.',
    admin: 'All of that, plus delete cards, read the log and let an AI assistant in.',
  } satisfies Record<Role, string>,
  keyStuck: 'The key did not turn.',
  zeroRows: '0 rows',
  building:
    "An apartment building at dusk, cut open like a doll's house. One flat is empty and dark. In the others the curtains are closed and only shadows show: an octopus, a tuba player, a giraffe that does not quite fit.",

  madeBy: 'Made by Carmen Cecilia León',
  source: 'Source code of this project',

  board: 'Board',
  yourKey: 'Your key',
  workspace: 'Workspace',
  activity: 'Activity',
  apiKeys: 'API keys',
  leave: 'Leave',
  yoursFor: (time: string) => `Yours for ${time}, then cleared out`,
  canMove: 'Use the Move button on a card',
  canMoveWithMouse: ', drag it, or select it with Tab and press Alt with an arrow key',
  canOnlyLook: 'This key lets you look. Take the editor key to move things.',
  openingDoor: 'Opening the door',
  switchingLights: 'Switching on the lights',
  noBoards: 'This workspace has no boards.',
  couldNotOpen: 'tenantboard could not be opened.',
  boardsFailed: 'The boards could not be loaded.',
  boardFailed: 'The board could not be loaded.',
  tryAgain: 'Try again',
  close: 'Close',
  dismiss: 'Dismiss',

  columns: {
    backlog: 'Backlog',
    doing: 'Doing',
    review: 'Review',
    done: 'Done',
  } satisfies Record<Status, string>,
  nobodyHere: 'Nobody in here yet.',
  move: 'Move',
  steps: {
    up: 'Up',
    down: 'Down',
    left: 'Left one column',
    right: 'Right one column',
  } satisfies Record<Direction, string>,
  moved: (card: string, column: string, place: number, size: number) =>
    `${card}: ${column}, ${place} of ${size}.`,
  cannotMove: (card: string, direction: Direction) => `${card} cannot move further ${direction}.`,
  wentBack: (card: string) => `"${card}" went back to where it was.`,
  newCard: 'New card',
  newCardIn: (column: string) => `New card in ${column}`,
  add: 'Add',
  addTo: (column: string) => `to ${column}`,

  editCard: 'Edit card',
  cardTitle: 'Title',
  cardDescription: 'Description',
  noDescription: 'No description.',
  viewOnly: 'Your key only opens the view. Switch to editor to change cards.',
  changedMeanwhile: 'Someone changed this card while you were editing. Its title is now',
  yourTextIsSafe:
    'Your text is still below. Save to replace their version, or close to leave it as it is.',
  save: 'Save',
  delete: 'Delete',
  deleteForGood: 'Delete for good',

  loadingActivity: 'Loading activity',
  activityFailed: 'The activity log could not be loaded.',
  nothingYet: 'Nothing has changed yet. Move a card and it will show up here.',
  did: {
    'card.created': 'added the card',
    'card.updated': 'edited the card',
    'card.moved': 'moved the card',
    'card.deleted': 'deleted the card',
    'key.created': 'created the API key',
    'key.revoked': 'revoked the API key',
  } as Record<string, string>,
  fromTo: (from: string, to: string) => ` from ${from} to ${to}`,
  showOlder: 'Show older',
  loading: 'Loading',
  assistants: 'Assistants',

  keyIntro: 'A key lets an assistant use this workspace through the MCP endpoint at',
  keyLimit: 'It never sees other workspaces.',
  name: 'Name',
  nameExample: 'Planning assistant',
  allowWriting: 'Allow adding, editing and moving cards',
  createKey: 'Create key',
  copyNow: 'Copy this key now. Only a hash is stored, so it cannot be shown again.',
  copyKey: 'Copy key',
  copied: 'Copied',
  activeKeys: 'Active keys',
  loadingKeys: 'Loading keys',
  keysFailed: 'The keys could not be loaded.',
  noKeys: 'No keys yet.',
  readAndWrite: 'Read and write',
  readOnly: 'Read only',
  revoke: 'Revoke',

  /** The server explains its refusals in English. Other languages go by the code. */
  problems: {} as Record<string, string>,
};

export type Words = typeof en;

const es: Words = {
  title: 'tenantboard: un tablero de proyectos con seguridad por filas y MCP',
  description:
    'Abre tu propio departamento en un edificio compartido: un tablero de proyectos donde PostgreSQL separa a cada inquilino y las personas y los asistentes de IA siguen las mismas reglas.',
  language: 'Idioma',

  pickAKey: 'Elige una llave y pasa',
  intro:
    'tenantboard es un tablero de proyectos para personas y asistentes de IA. Todas las visitas viven en la misma base de datos, como vecinos de un edificio, y nadie puede ver a través de las paredes. Tu departamento trae tarjetas de ejemplo y se vacía después de dos horas.',
  keys: 'Llaves',
  roles: { viewer: 'Visita', editor: 'Editor', admin: 'Admin' },
  roleCan: {
    viewer: 'Mira los tableros. El servidor rechaza cualquier cambio.',
    editor: 'Agrega, edita y mueve tarjetas.',
    admin:
      'Todo eso, y además borra tarjetas, revisa la actividad y deja entrar a un asistente de IA.',
  },
  keyStuck: 'La llave no giró.',
  zeroRows: '0 filas',
  building:
    'Un edificio de departamentos al anochecer, abierto como una casa de muñecas. Un departamento está vacío y a oscuras. En los demás las cortinas están cerradas y solo se ven sombras: un pulpo, alguien que toca la tuba, una jirafa que no cabe del todo.',

  madeBy: 'Hecho por Carmen Cecilia León',
  source: 'Código fuente de este proyecto',

  board: 'Tablero',
  yourKey: 'Tu llave',
  workspace: 'Espacio de trabajo',
  activity: 'Actividad',
  apiKeys: 'Claves de API',
  leave: 'Salir',
  yoursFor: (time) => `Es tuyo por ${time}, después se vacía`,
  canMove: 'Usa el botón Mover de una tarjeta',
  canMoveWithMouse: ', arrástrala, o selecciónala con Tab y presiona Alt con una flecha',
  canOnlyLook: 'Con esta llave solo puedes mirar. Toma la de editor para mover cosas.',
  openingDoor: 'Abriendo la puerta',
  switchingLights: 'Encendiendo las luces',
  noBoards: 'Este espacio no tiene tableros.',
  couldNotOpen: 'No pudimos abrir tenantboard.',
  boardsFailed: 'No pudimos cargar los tableros.',
  boardFailed: 'No pudimos cargar el tablero.',
  tryAgain: 'Intentar de nuevo',
  close: 'Cerrar',
  dismiss: 'Entendido',

  columns: { backlog: 'Pendiente', doing: 'En curso', review: 'Revisión', done: 'Listo' },
  nobodyHere: 'Aquí no hay nada todavía.',
  move: 'Mover',
  steps: {
    up: 'Arriba',
    down: 'Abajo',
    left: 'Una columna a la izquierda',
    right: 'Una columna a la derecha',
  },
  moved: (card, column, place, size) => `${card}: ${column}, ${place} de ${size}.`,
  cannotMove: (card, direction) => {
    const way = { up: 'arriba', down: 'abajo', left: 'a la izquierda', right: 'a la derecha' };
    return `${card} no puede ir más ${way[direction]}.`;
  },
  wentBack: (card) => `"${card}" volvió a su lugar.`,
  newCard: 'Nueva tarjeta',
  newCardIn: (column) => `Nueva tarjeta en ${column}`,
  add: 'Agregar',
  addTo: (column) => `a ${column}`,

  editCard: 'Editar tarjeta',
  cardTitle: 'Título',
  cardDescription: 'Descripción',
  noDescription: 'Sin descripción.',
  viewOnly: 'Tu llave solo sirve para mirar. Cambia a editor para modificar tarjetas.',
  changedMeanwhile: 'Alguien cambió esta tarjeta mientras la editabas. Ahora su título es',
  yourTextIsSafe:
    'Tu texto sigue aquí abajo. Guarda para reemplazar la otra versión, o cierra para dejarla como está.',
  save: 'Guardar',
  delete: 'Borrar',
  deleteForGood: 'Borrar para siempre',

  loadingActivity: 'Cargando la actividad',
  activityFailed: 'No pudimos cargar la actividad.',
  nothingYet: 'Todavía no ha cambiado nada. Mueve una tarjeta y aparecerá aquí.',
  did: {
    'card.created': 'agregó la tarjeta',
    'card.updated': 'editó la tarjeta',
    'card.moved': 'movió la tarjeta',
    'card.deleted': 'borró la tarjeta',
    'key.created': 'creó la clave de API',
    'key.revoked': 'anuló la clave de API',
  },
  fromTo: (from, to) => ` de ${from} a ${to}`,
  showOlder: 'Ver anteriores',
  loading: 'Cargando',
  assistants: 'Asistentes',

  keyIntro: 'Con una clave, un asistente puede usar este espacio a través del servidor MCP en',
  keyLimit: 'Nunca ve otros espacios.',
  name: 'Nombre',
  nameExample: 'Asistente de planeación',
  allowWriting: 'Permitir que agregue, edite y mueva tarjetas',
  createKey: 'Crear clave',
  copyNow:
    'Copia esta clave ahora. Solo guardamos su huella, así que no podremos mostrarla otra vez.',
  copyKey: 'Copiar clave',
  copied: 'Copiada',
  activeKeys: 'Claves activas',
  loadingKeys: 'Cargando las claves',
  keysFailed: 'No pudimos cargar las claves.',
  noKeys: 'Todavía no hay claves.',
  readAndWrite: 'Puede leer y escribir',
  readOnly: 'Solo puede leer',
  revoke: 'Anular',

  problems: {
    unreachable: 'No pudimos conectar con el servidor. Revisa tu conexión.',
    unauthorized: 'Tu sesión terminó. Vuelve a elegir una llave.',
    forbidden: 'Tu llave no permite hacer esto.',
    csrf: 'La página quedó desactualizada. Recárgala.',
    not_found: 'Ya no está en este espacio.',
    version_conflict: 'Alguien más cambió esta tarjeta antes.',
    limit_reached: 'Llegaste al límite de este espacio. Borra o anula algo antes de agregar más.',
    invalid_input: 'No pudimos guardar lo que escribiste. Revísalo e intenta de nuevo.',
    rate_limited: 'Son demasiadas peticiones. Espera un minuto e intenta de nuevo.',
    demo_full: 'Todos los espacios de prueba están ocupados. Intenta más tarde.',
    internal: 'Algo falló de nuestro lado.',
  },
};

export const languages = { en: { name: 'English', words: en }, es: { name: 'Español', words: es } };
export type Language = keyof typeof languages;
