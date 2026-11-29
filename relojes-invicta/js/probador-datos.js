// Probador real: fotos de muñecas (mismo encuadre, 10 tonos de piel ordenados de claro a oscuro)
// y fotos frontales reales de los relojes, sin fondo.
// MUNECA: geometría medida sobre las fotos (en px de la imagen de 1200×800).
export const MUNECA = {
  ancho: 1200, alto: 800,
  x: 500,              // centro del reloj (eje horizontal) · sobre la muñeca, antes de la mano
  y: 387,              // centro del reloj (eje vertical)
  grosor: 320,        // grosor visible del antebrazo en esa zona
  angulo: -3,     // inclinación del brazo (grados)
  cmReferencia: 17.5,  // contorno de muñeca que corresponde a la foto
  silueta: 'img/munecas/silueta.png',
  // contorno del brazo cada 20 px: [x, borde superior, borde inferior]
  perfil: [[0, 255, 665], [20, 255, 661], [40, 256, 655], [60, 255, 650], [80, 256, 644], [100, 256, 638], [120, 255, 633], [140, 255, 629], [160, 255, 622], [180, 253, 617], [200, 254, 613], [220, 252, 608], [240, 252, 604], [260, 251, 598], [280, 249, 594], [300, 247, 590], [320, 246, 585], [340, 244, 580], [360, 242, 575], [380, 239, 571], [400, 235, 567], [420, 234, 563], [440, 231, 560], [460, 226, 556], [480, 224, 553], [500, 223, 549], [520, 224, 547], [540, 224, 545], [560, 223, 544], [580, 221, 544], [600, 217, 548], [620, 213, 557], [640, 207, 570], [660, 202, 585], [680, 197, 601], [700, 192, 617], [720, 187, 631], [740, 183, 645], [760, 180, 658], [780, 177, 671], [800, 175, 683], [820, 173, 694], [840, 170, 702], [860, 167, 708], [880, 163, 716], [900, 160, 725], [920, 158, 734], [940, 156, 743], [960, 159, 750], [980, 169, 759], [1000, 185, 762], [1020, 205, 760], [1040, 232, 750], [1060, 260, 719], [1080, 275, 696], [1100, 296, 682], [1120, 363, 671], [1140, 377, 656], [1160, 420, 575], [1180, 501, 548], [1200, null, null]],
};

export const TONOS = [
 {
  "id": "tono-01",
  "nombre": "Muy claro",
  "foto": "img/munecas/tono-01.jpg",
  "color": "#edbca6"
 },
 {
  "id": "tono-02",
  "nombre": "Claro",
  "foto": "img/munecas/tono-02.jpg",
  "color": "#e1a884"
 },
 {
  "id": "tono-03",
  "nombre": "Claro rosado",
  "foto": "img/munecas/tono-03.jpg",
  "color": "#e2a680"
 },
 {
  "id": "tono-04",
  "nombre": "Claro medio",
  "foto": "img/munecas/tono-04.jpg",
  "color": "#cb8b63"
 },
 {
  "id": "tono-05",
  "nombre": "Medio",
  "foto": "img/munecas/tono-05.jpg",
  "color": "#b9794e"
 },
 {
  "id": "tono-06",
  "nombre": "Trigueño claro",
  "foto": "img/munecas/tono-06.jpg",
  "color": "#b16e4a"
 },
 {
  "id": "tono-07",
  "nombre": "Trigueño",
  "foto": "img/munecas/tono-07.jpg",
  "color": "#af6b48"
 },
 {
  "id": "tono-08",
  "nombre": "Canela",
  "foto": "img/munecas/tono-08.jpg",
  "color": "#aa6644"
 },
 {
  "id": "tono-09",
  "nombre": "Moreno",
  "foto": "img/munecas/tono-09.jpg",
  "color": "#8d5337"
 },
 {
  "id": "tono-10",
  "nombre": "Moreno oscuro",
  "foto": "img/munecas/tono-10.jpg",
  "color": "#70402f"
 }
];

// Relojes del catálogo con foto frontal oficial real, sin fondo (56 de 58: el S1 Rally 49980 y el Bolt 69797 no tienen foto frontal útil).
// ajuste = ancho de la foto / diámetro de la caja · cx, cy = centro de la caja dentro de la foto (0–1)
export const RELOJES_PROBADOR = [
 {
  "id": "pro-diver-28003",
  "foto": "img/probador/pro-diver-28003.webp",
  "cx": 0.458,
  "cy": 0.516,
  "ajuste": 1.096
 },
 {
  "id": "specialty-70772",
  "foto": "img/probador/specialty-70772.webp",
  "cx": 0.465,
  "cy": 0.457,
  "ajuste": 1.079
 },
 {
  "id": "objet-d-art-69452",
  "foto": "img/probador/objet-d-art-69452.webp",
  "cx": 0.466,
  "cy": 0.478,
  "ajuste": 1.079
 },
 {
  "id": "bolt-50601",
  "foto": "img/probador/bolt-50601.webp",
  "cx": 0.471,
  "cy": 0.515,
  "ajuste": 1.064
 },
 {
  "id": "objet-d-art-49500",
  "foto": "img/probador/objet-d-art-49500.webp",
  "cx": 0.466,
  "cy": 0.478,
  "ajuste": 1.078
 },
 {
  "id": "pro-diver-23426",
  "foto": "img/probador/pro-diver-23426.webp",
  "cx": 0.454,
  "cy": 0.504,
  "ajuste": 1.113
 },
 {
  "id": "speedway-50807",
  "foto": "img/probador/speedway-50807.webp",
  "cx": 0.466,
  "cy": 0.464,
  "ajuste": 1.077
 },
 {
  "id": "specialty-70919",
  "foto": "img/probador/specialty-70919.webp",
  "cx": 0.463,
  "cy": 0.413,
  "ajuste": 1.091
 },
 {
  "id": "racing-70724",
  "foto": "img/probador/racing-70724.webp",
  "cx": 0.462,
  "cy": 0.467,
  "ajuste": 1.091
 },
 {
  "id": "specialty-70923",
  "foto": "img/probador/specialty-70923.webp",
  "cx": 0.462,
  "cy": 0.411,
  "ajuste": 1.09
 },
 {
  "id": "speedway-49361",
  "foto": "img/probador/speedway-49361.webp",
  "cx": 0.457,
  "cy": 0.485,
  "ajuste": 1.098
 },
 {
  "id": "racing-47548",
  "foto": "img/probador/racing-47548.webp",
  "cx": 0.465,
  "cy": 0.499,
  "ajuste": 1.086
 },
 {
  "id": "pro-diver-35129",
  "foto": "img/probador/pro-diver-35129.webp",
  "cx": 0.458,
  "cy": 0.457,
  "ajuste": 1.101
 },
 {
  "id": "aviator-44614",
  "foto": "img/probador/aviator-44614.webp",
  "cx": 0.47,
  "cy": 0.5,
  "ajuste": 1.116
 },
 {
  "id": "speedway-46849",
  "foto": "img/probador/speedway-46849.webp",
  "cx": 0.471,
  "cy": 0.499,
  "ajuste": 1.065
 },
 {
  "id": "speedway-70087",
  "foto": "img/probador/speedway-70087.webp",
  "cx": 0.472,
  "cy": 0.5,
  "ajuste": 1.051
 },
 {
  "id": "racing-69710",
  "foto": "img/probador/racing-69710.webp",
  "cx": 0.479,
  "cy": 0.48,
  "ajuste": 1.079
 },
 {
  "id": "racing-69707",
  "foto": "img/probador/racing-69707.webp",
  "cx": 0.479,
  "cy": 0.479,
  "ajuste": 1.079
 },
 {
  "id": "racing-69739",
  "foto": "img/probador/racing-69739.webp",
  "cx": 0.48,
  "cy": 0.479,
  "ajuste": 1.086
 },
 {
  "id": "racing-69775",
  "foto": "img/probador/racing-69775.webp",
  "cx": 0.467,
  "cy": 0.546,
  "ajuste": 1.385
 },
 {
  "id": "racing-69738",
  "foto": "img/probador/racing-69738.webp",
  "cx": 0.499,
  "cy": 0.286,
  "ajuste": 1.206
 },
 {
  "id": "racing-69736",
  "foto": "img/probador/racing-69736.webp",
  "cx": 0.479,
  "cy": 0.476,
  "ajuste": 1.081
 },
 {
  "id": "racing-69676",
  "foto": "img/probador/racing-69676.webp",
  "cx": 0.473,
  "cy": 0.484,
  "ajuste": 1.088
 },
 {
  "id": "specialty-43934",
  "foto": "img/probador/specialty-43934.webp",
  "cx": 0.46,
  "cy": 0.5,
  "ajuste": 1.093
 },
 {
  "id": "racing-48709",
  "foto": "img/probador/racing-48709.webp",
  "cx": 0.452,
  "cy": 0.499,
  "ajuste": 1.107
 },
 {
  "id": "pro-diver-47222",
  "foto": "img/probador/pro-diver-47222.webp",
  "cx": 0.494,
  "cy": 0.476,
  "ajuste": 1.054
 },
 {
  "id": "pro-diver-30112",
  "foto": "img/probador/pro-diver-30112.webp",
  "cx": 0.458,
  "cy": 0.501,
  "ajuste": 1.094
 },
 {
  "id": "s1-rally-70843",
  "foto": "img/probador/s1-rally-70843.webp",
  "cx": 0.474,
  "cy": 0.476,
  "ajuste": 1.057
 },
 {
  "id": "specialty-49673",
  "foto": "img/probador/specialty-49673.webp",
  "cx": 0.469,
  "cy": 0.499,
  "ajuste": 1.076
 },
 {
  "id": "specialty-47478",
  "foto": "img/probador/specialty-47478.webp",
  "cx": 0.468,
  "cy": 0.499,
  "ajuste": 1.073
 },
 {
  "id": "racing-69667",
  "foto": "img/probador/racing-69667.webp",
  "cx": 0.474,
  "cy": 0.484,
  "ajuste": 1.088
 },
 {
  "id": "racing-69658",
  "foto": "img/probador/racing-69658.webp",
  "cx": 0.475,
  "cy": 0.484,
  "ajuste": 1.093
 },
 {
  "id": "s1-rally-70804",
  "foto": "img/probador/s1-rally-70804.webp",
  "cx": 0.477,
  "cy": 0.495,
  "ajuste": 1.057
 },
 {
  "id": "s1-rally-70826",
  "foto": "img/probador/s1-rally-70826.webp",
  "cx": 0.469,
  "cy": 0.469,
  "ajuste": 1.074
 },
 {
  "id": "specialty-70895",
  "foto": "img/probador/specialty-70895.webp",
  "cx": 0.465,
  "cy": 0.475,
  "ajuste": 1.165
 },
 {
  "id": "s1-rally-70827",
  "foto": "img/probador/s1-rally-70827.webp",
  "cx": 0.467,
  "cy": 0.467,
  "ajuste": 1.075
 },
 {
  "id": "s1-rally-70822",
  "foto": "img/probador/s1-rally-70822.webp",
  "cx": 0.469,
  "cy": 0.469,
  "ajuste": 1.073
 },
 {
  "id": "angel-50111",
  "foto": "img/probador/angel-50111.webp",
  "cx": 0.476,
  "cy": 0.499,
  "ajuste": 1.056
 },
 {
  "id": "angel-50109",
  "foto": "img/probador/angel-50109.webp",
  "cx": 0.474,
  "cy": 0.499,
  "ajuste": 1.061
 },
 {
  "id": "specialty-69722",
  "foto": "img/probador/specialty-69722.webp",
  "cx": 0.463,
  "cy": 0.498,
  "ajuste": 1.076
 },
 {
  "id": "speedway-50987",
  "foto": "img/probador/speedway-50987.webp",
  "cx": 0.474,
  "cy": 0.499,
  "ajuste": 1.065
 },
 {
  "id": "s1-rally-69982",
  "foto": "img/probador/s1-rally-69982.webp",
  "cx": 0.47,
  "cy": 0.478,
  "ajuste": 1.059
 },
 {
  "id": "pro-diver-10664",
  "foto": "img/probador/pro-diver-10664.webp",
  "cx": 0.458,
  "cy": 0.5,
  "ajuste": 1.103
 },
 {
  "id": "aviator-48856",
  "foto": "img/probador/aviator-48856.webp",
  "cx": 0.469,
  "cy": 0.5,
  "ajuste": 1.074
 },
 {
  "id": "aviator-49077",
  "foto": "img/probador/aviator-49077.webp",
  "cx": 0.468,
  "cy": 0.499,
  "ajuste": 1.077
 },
 {
  "id": "pro-diver-47168",
  "foto": "img/probador/pro-diver-47168.webp",
  "cx": 0.458,
  "cy": 0.499,
  "ajuste": 1.103
 },
 {
  "id": "specialty-70053",
  "foto": "img/probador/specialty-70053.webp",
  "cx": 0.468,
  "cy": 0.449,
  "ajuste": 1.062
 },
 {
  "id": "specialty-70890",
  "foto": "img/probador/specialty-70890.webp",
  "cx": 0.466,
  "cy": 0.476,
  "ajuste": 1.079
 },
 {
  "id": "specialty-69013",
  "foto": "img/probador/specialty-69013.webp",
  "cx": 0.466,
  "cy": 0.474,
  "ajuste": 1.069
 },
 {
  "id": "specialty-69004",
  "foto": "img/probador/specialty-69004.webp",
  "cx": 0.466,
  "cy": 0.472,
  "ajuste": 1.071
 },
 {
  "id": "specialty-69864",
  "foto": "img/probador/specialty-69864.webp",
  "cx": 0.469,
  "cy": 0.451,
  "ajuste": 1.066
 },
 {
  "id": "specialty-12847",
  "foto": "img/probador/specialty-12847.webp",
  "cx": 0.462,
  "cy": 0.505,
  "ajuste": 1.101
 },
 {
  "id": "specialty-69016",
  "foto": "img/probador/specialty-69016.webp",
  "cx": 0.466,
  "cy": 0.474,
  "ajuste": 1.069
 },
 {
  "id": "pro-diver-47165",
  "foto": "img/probador/pro-diver-47165.webp",
  "cx": 0.456,
  "cy": 0.501,
  "ajuste": 1.098
 },
 {
  "id": "speedway-48913",
  "foto": "img/probador/speedway-48913.webp",
  "cx": 0.472,
  "cy": 0.5,
  "ajuste": 1.066
 },
 {
  "id": "pro-diver-47171",
  "foto": "img/probador/pro-diver-47171.webp",
  "cx": 0.456,
  "cy": 0.499,
  "ajuste": 1.101
 }
];
