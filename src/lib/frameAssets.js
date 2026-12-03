export const FRAME_ASSETS = {
  'Moldura Acadêmica': '/img/da90c6cd39.png',
  'Moldura Básica': '/img/b09af28f98.png',
  'Moldura Matemática Dominada': '/img/448fb26136.png',
  'Moldura Neon': '/img/dbfd4ee1da.png',
  'Moldura Galáxia': '/img/27243cb1ad.png',
};

export const getFrameAsset = (item) => FRAME_ASSETS[item?.item_title || item?.title] || null;