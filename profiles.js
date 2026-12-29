// The body sections are in metres. Profile stations run from the bonnet
// through the shoulders to the rear glass. The last curve is the rear face
// in side view, from the lower edge of the bumper to the deck crease.
// E82 1 Series M Coupé: short upright cabin, high hip, a recessed trunk
// plate and a separate ducktail. The cut line below the plate is the boot.
export const oneMCoupe={
 start:-.982,peak:-.203,b:.463,c:1.195,pane:1.052,rail:.704,tip:.807,fall:.037,top:.049,flare:.079,back:.193,taper:4.26,
 roof:[[-.207,.137],[-.085,.058],[0,.024],[.129,.007]],
 belt:[.722,.884,.916,.981,1.013,1.051],pill:[.153,.072,.346],crease:.039,scallop:.036,shoulder:.875,lip:.032,screen:.939,
 stamp:[[0,-.091],[.082,-.047],[.179,-.012],[.282,.002],[.375,.001],[.441,-.019],[.471,-.058],[.516,-.076],[.68,-.064],[.798,-.052],[.854,-.042],[.928,-.021],[.98,-.013],[1,-.033]],
 well:[.384,.536,.73,.808,.046],backDrop:.049,corner:.167,wing:[.229,.875,.741],div:.906
}
export const bodies=[
 // A3 Sportback. Wide flat shoulder, separate rear quarter pane, wide arch.
 {start:-1.19,peak:-.34,b:.145,c:1.532,pane:1.141,rail:.742,tip:.923,fall:.022,top:.051,flare:.036,back:.229,taper:4.25,
  roof:[[-.215,.118],[-.096,.052],[0,.027],[.116,.009]],
  belt:[.724,.879,.948,.974,1.003,1.041],pill:[.16,.073,.39],crease:.033,scallop:.043,shoulder:.899,lip:.189,screen:.932,
  stamp:[[0,-.065],[.065,-.027],[.236,-.012],[.344,0],[.426,-.014],[.509,-.047],[.525,-.074],[.574,-.065],[.78,-.079],[.847,-.063],[.862,-.032],[.928,-.043],[1,-.069]],
  well:[.35,.465,.795,.84,.029],backDrop:.034,corner:.17,wing:[.24,.872,.744],div:.89},
 // F20 LCI 125i. Long bonnet, rearward cabin and a short boot lid.
 // The plate well lives in the lower bumper, beneath the hatch line.
 {start:-.869,peak:-.095,b:.257,c:1.435,pane:1.09,rail:.749,tip:.906,fall:.058,top:.062,flare:.042,back:.249,taper:3.39,
  roof:[[-.244,.166],[-.094,.063],[0,.031],[.126,.01]],
  belt:[.711,.879,.948,.985,1.012,1.008],pill:[.161,.072,.365],crease:.025,scallop:.043,shoulder:.87,lip:.129,screen:.94,
  stamp:[[0,-.109],[.065,-.051],[.119,-.019],[.167,-.026],[.231,-.013],[.355,.001],[.423,.006],[.488,-.007],[.51,-.059],[.558,-.092],[.628,-.083],[.786,-.071],[.877,-.026],[.922,-.019],[1,-.066]],
  well:[.363,.226,.427,.455,.061],backDrop:.05,corner:.207,wing:[.322,.925,.716],div:.838},
 // C118. Long tapered greenhouse, low deck and rounded shoulders.
 {start:-1.22,peak:-.299,b:.139,c:1.402,pane:1.087,rail:.703,tip:.804,fall:.086,top:.064,flare:.031,back:.308,taper:2.71,
  roof:[[-.259,.134],[-.129,.066],[0,.035],[.159,.013]],
  belt:[.671,.831,.922,.982,1.012,1.064],pill:[.17,.098,.55],crease:.011,scallop:.026,shoulder:.788,lip:.037,screen:.971,
  stamp:[[0,-.105],[.079,-.053],[.16,-.026],[.251,0],[.339,-.004],[.397,-.023],[.421,-.055],[.449,-.061],[.599,-.069],[.772,-.051],[.794,-.018],[.896,-.033],[.974,-.056],[1,-.073]],
  well:[.393,.497,.753,.804,.05],backDrop:.068,corner:.237,wing:[.376,.895,.782],div:.923},
 // G42. Long front doors and rear-set cabin above the short high deck.
 {start:-.986,peak:-.211,b:.482,c:1.223,pane:1.084,rail:.712,tip:.823,fall:.054,top:.051,flare:.045,back:.215,taper:4.58,
  roof:[[-.23,.145],[-.083,.067],[0,.029],[.13,.011]],
  belt:[.708,.865,.934,.99,1.033,1.05],pill:[.173,.077,.328],crease:.03,scallop:.031,shoulder:.855,lip:.024,screen:.949,
  stamp:[[0,-.083],[.114,-.032],[.233,-.021],[.263,-.015],[.363,.002],[.412,-.001],[.494,-.018],[.512,-.053],[.654,-.058],[.781,-.041],[.797,-.014],[.949,-.021],[.986,-.036],[1,-.062]],
  well:[.409,.569,.763,.804,.047],backDrop:.048,corner:.158,wing:[.254,.87,.715],div:.919},
 // W177 hatchback. Drooping bonnet and a shallow, tapered backlight.
 {start:-1.267,peak:-.313,b:.115,c:1.482,pane:1.083,rail:.721,tip:.911,fall:.061,top:.075,flare:.04,back:.262,taper:3.12,
  roof:[[-.292,.148],[-.154,.075],[0,.037],[.155,.011]],
  belt:[.676,.821,.901,.934,.975,1.016],pill:[.145,.104,.492],crease:.012,scallop:.028,shoulder:.815,lip:.179,screen:.919,
  stamp:[[0,-.102],[.064,-.067],[.137,-.023],[.205,.004],[.314,.012],[.369,-.008],[.39,-.035],[.433,-.044],[.521,-.058],[.735,-.05],[.778,-.026],[.847,-.029],[.92,-.021],[1,-.06]],
  well:[.379,.46,.728,.769,.049],backDrop:.061,corner:.256,wing:[.312,.912,.729],div:.907},
 // A1 8X three-door. Short rear overhang, two long doors and a wide C-pillar.
 {start:-1.044,peak:-.324,b:.527,c:1.343,pane:1.12,rail:.727,tip:.89,fall:.061,top:.067,flare:.042,back:.204,taper:3.43,
  roof:[[-.238,.145],[-.104,.057],[0,.022],[.116,.007]],
  belt:[.716,.864,.94,.973,.983,.991],pill:[.132,.063,.463],crease:.025,scallop:.028,shoulder:.86,lip:.153,screen:.891,
  stamp:[[0,-.119],[.067,-.063],[.163,-.029],[.223,-.003],[.313,.004],[.434,-.011],[.503,-.036],[.531,-.084],[.615,-.089],[.777,-.065],[.797,-.011],[.838,-.029],[.932,-.059],[1,-.092]],
  well:[.377,.566,.779,.808,.044],backDrop:.057,corner:.178,wing:[.187,.904,.68],div:.947},
 // Golf Mk8.5 five-door. Upright tailgate, thick C-pillar, crisp shoulder
 // above a shallow door scallop and a low bumper-mounted plate recess.
 {start:-1.075,peak:-.292,b:.141,c:1.378,pane:1.085,rail:.753,tip:.918,fall:.039,top:.058,flare:.034,back:.184,taper:4.05,
  roof:[[-.226,.118],[-.108,.05],[0,.024],[.128,.008]],
  belt:[.708,.884,.952,.982,1.010,1.040],pill:[.158,.076,.296],crease:.036,scallop:.027,shoulder:.876,lip:.146,screen:.93,
  stamp:[[0,-.078],[.07,-.04],[.21,-.018],[.32,-.004],[.43,-.012],[.52,-.034],[.6,-.058],[.68,-.058],[.77,-.064],[.84,-.052],[.87,-.028],[.93,-.036],[1,-.062]],
  well:[.335,.238,.352,.412,.042],backDrop:.031,corner:.176,wing:[.255,.882,.742],div:.9},
 // FL5 fastback. Low bonnet, a long sloping rear window, broad wheel arches.
 {start:-1.214,peak:-.255,b:.114,c:1.384,pane:1.047,rail:.703,tip:.826,fall:.064,top:.064,flare:.063,back:.221,taper:3.27,
  roof:[[-.265,.146],[-.116,.068],[0,.035],[.172,.009]],
  belt:[.665,.838,.893,.948,.977,1.012],pill:[.205,.095,.505],crease:.023,scallop:.036,shoulder:.869,lip:.033,screen:.939,
  stamp:[[0,-.115],[.071,-.061],[.146,-.004],[.239,.005],[.35,-.005],[.406,-.012],[.452,-.048],[.55,-.069],[.742,-.065],[.802,-.05],[.9,-.02],[1,-.041]],
  well:[.357,.428,.712,.796,.045],backDrop:.049,corner:.193,wing:[.365,.925,.714],div:.942},
 // Focus Mk4. Long windscreen base, kicked rear shoulder, glass taper
 // and a recessed central plate between the two hatch character lines.
 {start:-1.123,peak:-.248,b:.182,c:1.485,pane:1.112,rail:.743,tip:.906,fall:.053,top:.064,flare:.043,back:.214,taper:3.62,
  roof:[[-.244,.141],[-.115,.061],[0,.031],[.15,.008]],
  belt:[.719,.859,.921,.959,1.015,1.041],pill:[.149,.112,.393],crease:.041,scallop:.037,shoulder:.893,lip:.155,screen:.926,
  stamp:[[0,-.099],[.102,-.041],[.2,-.009],[.316,.005],[.397,-.017],[.428,-.058],[.541,-.074],[.662,-.064],[.696,-.021],[.757,-.028],[.843,-.047],[.954,-.052],[1,-.062]],
  well:[.398,.416,.654,.711,.042],backDrop:.045,corner:.192,wing:[.285,.899,.724],div:.918}
]
