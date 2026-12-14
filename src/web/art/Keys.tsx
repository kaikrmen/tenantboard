import type { Role } from '../../shared/contract.js';

const outline = {
  stroke: '#1e1633',
  strokeWidth: 5,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const;

/** Its bow is an eye: it looks and does nothing else. */
function ViewerKey() {
  return (
    <>
      <path fill="#b9dcea" d="M52 122h18v132H52z" />
      <path fill="#b9dcea" d="M70 206h22v14H82v8h12v18H70z" />
      <path fill="#7fb3c9" d="M62 122h8v132h-8zM70 238h24v8H70z" />
      <path {...outline} fill="none" d="M52 122v132h18v-8h24v-18H82v-8h10v-14H70v-84" />
      <path fill="#d9eef6" d="M4 82Q60 18 116 82Q60 146 4 82Z" />
      <path fill="#7fb3c9" d="M116 82Q60 146 4 82Q60 124 116 82Z" />
      <circle cx="60" cy="80" r="27" fill="#fff" />
      <path {...outline} fill="none" d="M4 82Q60 18 116 82Q60 146 4 82Z" />
      <circle {...outline} cx="60" cy="80" r="27" fill="none" />
      <g className="iris">
        <circle cx="60" cy="80" r="16" fill="#2b5c93" />
        <circle cx="60" cy="80" r="7.5" fill="#1e1633" />
        <circle cx="54" cy="74" r="4" fill="#fff" />
      </g>
      <path {...outline} strokeWidth="4" d="M24 48l-9-12M44 36l-5-14M76 36l5-14M96 48l9-12" />
    </>
  );
}

/** A pencil that somebody cut teeth into. */
function EditorKey() {
  return (
    <>
      <path fill="#ff9aa8" d="M42 56q0-24 18-24t18 24v12H42z" />
      <path fill="#e8476a" d="M62 32q16 2 16 24v12H62z" />
      <path fill="#c8cfe0" d="M40 66h40v22H40z" />
      <path fill="#98a2bd" d="M62 66h18v22H62z" />
      <path fill="#f58b3c" d="M40 88h40v126H40z" />
      <path fill="#ffb066" d="M40 88h12v126H40z" />
      <path fill="#cf6420" d="M68 88h12v126H68z" />
      <path fill="#cf6420" d="M80 142h24v16H92v10h16v20H80z" />
      <path fill="#f3d3a4" d="M40 214h40l-20 46z" />
      <path fill="#1e1633" d="M52 242h16l-8 18z" />
      <path
        {...outline}
        fill="none"
        d="M42 56q0-24 18-24t18 24v10h2v76h24v16H92v10h16v20H80v26l-20 46-20-46V66h2zM40 66h40M40 88h40M40 214q10-9 20 0 10-9 20 0"
      />
      <path
        {...outline}
        strokeWidth="2.5"
        fill="none"
        d="M52 90v120M68 90v120M47 72v10M54 72v10M66 72v10M73 72v10"
      />
    </>
  );
}

/** Opens everything, and knows it. */
function AdminKey() {
  return (
    <>
      <path fill="#ffc94d" d="M50 134h20v122H50z" />
      <path fill="#ffc94d" d="M70 186h30v12H88v8h12v10H88v8h18v22H70z" />
      <path fill="#d08f1d" d="M62 134h8v122h-8zM70 238h36v8H70z" />
      <path
        {...outline}
        fill="none"
        d="M50 134v122h20v-10h36v-22H88v-8h12v-10H88v-8h12v-12H70v-52"
      />
      <path fill="#ffc94d" d="M10 112L2 44l30 24L60 24l28 44 30-24-8 68z" />
      <path fill="#d08f1d" d="M110 112H10l-2-14h104zM118 44l-8 68H84q20-20 34-68z" />
      <path fill="#1e1633" d="M42 92q0-16 18-16t18 16z" />
      <path
        {...outline}
        fill="none"
        d="M10 112L2 44l30 24L60 24l28 44 30-24-8 68zM42 92q0-16 18-16t18 16z"
      />
      <path fill="#ffc94d" {...outline} d="M6 112h108v20H6z" />
      <circle cx="28" cy="122" r="5" fill="#e8476a" />
      <circle cx="60" cy="122" r="5" fill="#2b5c93" />
      <circle cx="92" cy="122" r="5" fill="#e8476a" />
      <circle {...outline} cx="60" cy="18" r="8" fill="#e8476a" />
      <circle {...outline} cx="2" cy="38" r="6" fill="#ffc94d" />
      <circle {...outline} cx="118" cy="38" r="6" fill="#ffc94d" />
    </>
  );
}

const drawings = { viewer: ViewerKey, editor: EditorKey, admin: AdminKey };

export function Key({ role }: { role: Role }) {
  const Drawing = drawings[role];
  return (
    <svg className="key" data-role={role} viewBox="-10 0 140 272" aria-hidden="true">
      <Drawing />
    </svg>
  );
}
