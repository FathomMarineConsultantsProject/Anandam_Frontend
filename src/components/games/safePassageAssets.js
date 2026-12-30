// Exact filenames from your supplied src/assets/brain games directory.
// No copying or renaming of these existing PNGs is necessary.
import tanker from "../../assets/brain games/tanker.png";
import container from "../../assets/brain games/Colorful Container Ship with Waking Stern 1.png";
import car from "../../assets/brain games/car carrier.png";
import roro from "../../assets/brain games/roro.png";
import ferry from "../../assets/brain games/ro pax.png";
import trophy from "../../assets/brain games/Group 1597885785 (1).png";
import loss from "../../assets/brain games/loss-result-icon.png";

import hormuz from "../../assets/brain games/safe-passage/hormuz.webp";
import gibraltar from "../../assets/brain games/safe-passage/gibraltar.webp";
import dover from "../../assets/brain games/safe-passage/dover.webp";
import bab from "../../assets/brain games/safe-passage/bab-el-mandeb.webp";

// Optional high-resolution original exports. If these named PNGs exist they
// automatically replace the preview crops, without changing the React code.
const originals=import.meta.glob("../../assets/brain games/safe-passage/*-hd.png",{eager:true,query:"?url",import:"default"});
const mapAsset=(name,preview)=>originals[`../../assets/brain games/safe-passage/${name}-hd.png`]||preview;
export const SHIP_ART={tanker,container,car,roro,ferry};
export const MAP_ART={hormuz:mapAsset("hormuz",hormuz),gibraltar:mapAsset("gibraltar",gibraltar),dover:mapAsset("dover",dover),"bab-el-mandeb":mapAsset("bab-el-mandeb",bab)};
export const RESULT_ART={won:trophy,lost:loss};
