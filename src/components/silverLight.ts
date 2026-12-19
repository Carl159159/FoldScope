// Shared lighting coordinates for the water, type and Cα portrait.
export function createLight(day:boolean){
  return {day:day?1:0,x:.73,y:.25,aimX:.73,aimY:.25,
    rippleX:.7,rippleY:.5,water:0,age:10,signal:10,pulse:0}
}
export type SilverLight=ReturnType<typeof createLight>
export function touchWater(light:SilverLight,x:number,y:number){
  light.rippleX=x;light.rippleY=y;light.age=0
}
export function illuminate(light:SilverLight){
  light.signal=0
  light.pulse++
  touchWater(light,.28,.43)
}
