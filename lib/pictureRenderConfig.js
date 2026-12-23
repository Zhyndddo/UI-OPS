// Round 569 — "Picture render" (Tools -> Picture render tab): types a name onto a designated picture at a FIXED spot.
// Everything that changes per invitation lives here, hard coded on purpose (same position every time, batch style).
//
// TO SET UP THE REAL PICTURE (done by the developer when the picture, font and colour are sent):
//   1. put the picture in public/picture-render/ (e.g. invitation.png) and set `src` below
//   2. put the font file in public/picture-render/ and fill `font` (family + file); leave null to use the system bold font
//   3. set text.x / text.y (the point the name is aligned to, in PICTURE pixels), text.maxWidth, text.color, text.fontSize
// With src = null the tab shows a grey PLACEHOLDER picture with a dashed box where the name will go, so the whole flow
// (render, download, zip, save to Drive) can be tried before the real picture arrives.
export const PICTURE_TEMPLATES = [
  {   // Round 848 — "In collaboration with" card (1563 x 1563, name blanked out of the Canva page). Only PICTURE_TEMPLATES[0] is used by the page; the old invitation stays below.
    id: "collab",
    label: "In collaboration with",
    src: "/picture-render/collab-template.png",
    width: 1563,
    height: 1563,
    driveFolder: "picture-render/collab",
    font: { family: "CollabFont", src: "/picture-render/collab-font.otf", weight: "800", style: "normal" },
    text: {
      x: 781,                  // centre of the picture
      y: 483,                  // with wrap: the vertical CENTRE of the name block (cap height band of the old single line = 405..561)
      align: "center",
      baseline: "alphabetic",
      wrap: true,              // long names break onto 2-3 balanced lines instead of shrinking to nothing
      maxWidth: 1180,
      maxHeight: 640,          // block may use y 163..803 (the grey "IN COLLABORATION WITH" starts at ~860)
      lineHeight: 1.2,
      fontSize: 196,           // cap height ~142 px
      minFontSize: 70,
      fontWeight: "800",
      fontStyle: "normal",
      fallbackFamily: "Arial, 'Helvetica Neue', sans-serif",
      color: "#FF8500",        // orange sampled from the Canva card
      uppercase: true,
    },
  },
  {
    id: "invitation",
    label: "Invitation",
    src: "/picture-render/invitation.png",   // RIAV / VCRRM invitation, 1055 x 1491
    width: 1080,               // placeholder size only; with a real picture its own size is used
    height: 1350,
    driveFolder: "picture-render/invitation",   // inside the same Drive folder as the Halloween pictures
    // Font = Be Vietnam Pro Bold Italic (matches the finished invitation). Replace the file if the real font is sent.
    font: { family: "InviteFont", src: "/picture-render/invite-font.ttf", weight: "700", style: "italic" },
    text: {
      x: 528,                  // anchor point (picture pixels): centre under "Kính mời"
      y: 258,                  // Round 582: 6 px lower so the name no longer touches the "Kính mời" row
      align: "center",         // "left" | "center" | "right": which way the name grows from the anchor
      baseline: "alphabetic",  // "alphabetic" | "middle" | "top" | "bottom"
      maxWidth: 760,           // a long name shrinks (never below minFontSize) so it stays inside this width
      fontSize: 37,               // Round 582: ~0.86x of the old 43
      minFontSize: 19,
      fontWeight: "700",
      fontStyle: "italic",     // like "Kính mời" (the browser slants the font if it has no italic file)
      fallbackFamily: "Arial, 'Helvetica Neue', sans-serif",
      color: "#193f87",        // blue of the name in the finished invitation
      uppercase: false,
    },
  },
];

export const MAX_NAMES_PER_BATCH = 200;

// Public page (/picture, no login, shared access code): smaller batches + the server-side limits live in app/api/picture-render-public/route.js
export const PUBLIC_MAX_NAMES = 30;

// Round 879 — "QR code" access codes: a code of this template opens the QR maker on /picture (link -> QR PNG, saved in Drive picture-render/qr-code + a Sheet log).
// It is NOT a picture template (no name is printed on a design), so it is kept out of PICTURE_TEMPLATES (the staff picture dropdown); only the access-code lists use CODE_TEMPLATES.
export const QR_TEMPLATE = { id: "qr", label: "QR code (link → PNG)", driveFolder: "picture-render/qr-code", kind: "qr" };
export const CODE_TEMPLATES = [...PICTURE_TEMPLATES, QR_TEMPLATE];
export const QR_SIZES = [   // what the person picks on the page (target width in pixels; the real size is a whole number of modules)
  { id: "s", label: "Small (~500 px)", px: 500 },
  { id: "m", label: "Medium (~1000 px)", px: 1000 },
  { id: "l", label: "Large (~2000 px)", px: 2000 },
  { id: "xl", label: "Extra large (~3000 px)", px: 3000 },
];
