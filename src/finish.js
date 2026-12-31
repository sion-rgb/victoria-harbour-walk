// Panoramas and custom atlas shaders store display RGB. Apply the same
// white balance and soft highlight shoulder in linear light to each pass.
export const response=`
vec3 vhGrade(vec3 c,float daylight,float afterDark){
 vec3 balance=mix(vec3(1.047,.988,.945),vec3(1.01,1.018,1.028),daylight);
 balance=mix(balance,vec3(1.075,1.059,1.038),afterDark);
 vec3 linear=pow(max(c,vec3(0.)),vec3(2.2))*balance;
 float shoulder=.76;
 vec3 spill=max(linear-shoulder,vec3(0.));
 linear=min(linear,vec3(shoulder))+.24*spill/(spill+.24);
 return pow(linear,vec3(1./2.2));
}
`;
