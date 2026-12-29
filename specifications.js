import {t} from './locale.js'
import {timbreFor} from './engine-timbre.js'
export {garageName} from './names.js'

export function reference(model,tier=0){
 const {litres,cyl}=timbreFor(model,tier)
 const size=litres.toFixed(litres===1.33?2:1)+' L'
 return size+' · '+t('直列 '+cyl+' 缸','Inline-'+cyl)
}

const gearboxNames={AT:'自动',MT:'手动',DCT:'双离合',CVT:'模拟 CVT'}
export function gearboxLabel(spec,manual){
 return t(spec.gearCount+'速 '+gearboxNames[spec.gearType],manual?'MT':'AT')
}
export function gearboxChoices(spec){
 return [t(spec.gearCount+'速自动','AT'),t(spec.gearCount+'速手动','MT')]
}
export function manualOnlyLabel(spec){
 return t(spec.gearCount+' 速手动  ·  仅手动挡','MT')
}
