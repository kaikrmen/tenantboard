/** The rest of the city: two layers of roofs, a low moon, and one window that is still awake. */
export function Skyline() {
  return (
    <div className="skyline" aria-hidden="true">
      <svg className="moon" viewBox="0 0 200 200">
        <circle cx="100" cy="100" r="92" fill="#ffe9b8" />
        <path
          fill="#f2cf8a"
          d="M158 28a92 92 0 0 1-118 141a92 92 0 0 0 118-141zM62 62a14 12 0 1 0 .1 0M96 112a20 17 0 1 0 .1 0M48 108a8 7 0 1 0 .1 0M112 52a9 8 0 1 0 .1 0"
        />
      </svg>
      <svg className="roofs far" viewBox="0 0 1600 420" preserveAspectRatio="xMinYMax slice">
        <path
          fill="#4f8fb0"
          d="M0 420V190h60v-50h26v50h70v60h90V250l50-46 50 46v30h80v-60h110v40h60v-50h14v-60h6v60h40v110h90v-60h120V90h30V60h50v30h30v140h90v-80l70-40 70 40v70h100v-100h140v60h70v-50h50v90h104v210z"
        />
      </svg>
      <svg className="roofs near" viewBox="0 0 1600 420" preserveAspectRatio="xMinYMax slice">
        <path
          fill="#1f4a75"
          d="M0 420V330h110v-30h60v40h80v-60h150v20h30v50h70v-40l60-44 60 44v30h110v-80h40v-26h60v26h40v110h110v-50h90v-70h130v70h60v60h90V210l56-40 56 40v70h118v140z"
        />
        <path fill="#ffc857" d="M1120 220h16v22h-16zM1150 260h16v22h-16zM1420 250h14v20h-14z" />
        <path fill="#2f6390" d="M1088 260h16v22h-16zM1450 250h14v20h-14zM960 320h16v22h-16z" />
      </svg>
    </div>
  );
}

/** What you see over your own roof: the same city, far away and pale. */
export function Roofs() {
  return (
    <svg
      className="roofs"
      viewBox="0 0 1600 100"
      preserveAspectRatio="xMinYMax slice"
      aria-hidden="true"
    >
      <path
        fill="#83c2cb"
        d="M0 100V62h70V44h20v18h60V30l34-22 34 22v40h80V50h90v-16h10V10h5v24h40v36h90V46h60V28h26v18h50v34h80V40l44-26 44 26v40h90V56h60V36h50v34h70V50h40V22h8v28h60v30h90V44l36-22 36 22v36h90V60h60V80h62v20z"
      />
    </svg>
  );
}
