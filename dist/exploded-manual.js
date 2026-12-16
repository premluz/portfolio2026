// Hand-authored exploded captures, for projects with no running app to capture (docs/EXPLODED_VIEW.md). Same record shape as
// the generated exploded-captures.js, which the capture script rewrites, so manual records live here. mergeCaptures in
// exploded-view.js joins the two and refuses a project id found in both.
// Positions and sizes are in the screen's own pixels. A ground still made from a video comes from
// `node scripts/exploded-poster.mjs <video> <still> [seconds]`, which also prints the video's size.
export const explodedManualCaptures=Object.freeze({
 // A screen recording of the Concept Proposal wizard (assets/exploded/playstation/base.mp4), 1440×900, played whole on
 // the ground slab. The still is its frame at 1 s.
 playstation:{
  width:1440,
  height:900,
  layers:{
   base:{
    src:'assets/exploded/playstation/base.webp',
    x:0,y:0,width:1440,height:900,radius:0,
    clip:{src:'assets/exploded/playstation/base.mp4'}
   }
  }
 },
 // A screen recording of GalaSwap / DeFi (assets/exploded/gala-defi/base.mp4), 1152×720, played whole on
 // the ground slab. The still is its frame at 1 s.
 'gala-defi':{
  width:1152,
  height:720,
  layers:{
   base:{
    src:'assets/exploded/gala-defi/base.webp',
    x:0,y:0,width:1152,height:720,radius:0,
    clip:{src:'assets/exploded/gala-defi/base.mp4'}
   }
  }
 }
});
