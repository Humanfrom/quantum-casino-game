// Noise is sampled in object space so the convection follows the rotating sphere.
const noise = /* glsl */ `
  uniform float time, power, hole;
  uniform vec3 tint;
  varying vec3 p;
  float hash(vec3 v) {
    v = fract(v * vec3(.1031,.1030,.0973));
    v += dot(v, v.yxz + 33.33);
    return fract((v.x + v.y) * v.z);
  }
  float noise(vec3 v) {
    vec3 i = floor(v);
    vec3 u = fract(v);
    u = u*u*(3.-2.*u);
    vec2 s = vec2(0.,1.);
    return mix(
      mix(mix(hash(i),hash(i+s.yxx),u.x), mix(hash(i+s.xyx),hash(i+s.yyx),u.x),u.y),
      mix(mix(hash(i+s.xxy),hash(i+s.yxy),u.x),mix(hash(i+s.xyy),hash(i+s.yyy),u.x),u.y),u.z);
  }
  float turbulence(vec3 v) {
    float sum = 0., amp = .5;
    for(int i=0; i<5; i++) {
      sum += amp * noise(v);
      v = v.yzx * 2.13 + 4.73;
      amp *= .54;
    }
    return sum;
  }
`;

export const vertex = /* glsl */ `
  varying vec3 p;
  varying vec3 n;
  void main() {
    p = position;
    n = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }
`;

export const photosphere =
  noise +
  /* glsl */ `
  varying vec3 n;
  void main() {
    vec3 q = normalize(p);
    float rim = 1.-abs(n.z);
    float t = time * .105;
    vec3 flow = vec3(turbulence(q*3.+t),turbulence(q*3.-t+20.),noise(q*6.+t));
    vec3 surface = q * 5. + flow * 2.8;
    float g = turbulence(surface + t);
    float cells = turbulence(surface * 5. + g*4. - t*1.7);
    float heat = .32 + (g-.48)*1.18 + (cells-.44)*1.05 + .24*rim*rim;
    heat += .26 * (1.-smoothstep(.0,.11,abs(g-.53)));
    vec3 dark = tint*tint*.36;
    vec3 fire = mix(dark,tint*1.06,smoothstep(.0,.48,heat));
    vec3 flare = mix(tint,vec3(1.),.36)*1.21;
    fire = mix(fire,flare,smoothstep(.34,.84,heat));
    fire += .54*smoothstep(.73,1.08,heat);
    fire *= .75 + .29*max(0., dot(n,normalize(vec3(-.43,.52,.75))));
    fire += tint*.9 * pow(rim,3.);
    // Keep the convection visible when a white star brightens on victory.
    float white = min(tint.r,min(tint.g,tint.b));
    fire *= (1.-.14*white)*(min(power,1.)+max(0.,power-1.)*.5);
    gl_FragColor = vec4(mix(fire, vec3(0.),hole),1.);
  }
`;

// A separate, transparent shell for the magnetic field. The lattice is projected
// from the curved surface so it foreshortens towards the edge.
export const shield =
  noise +
  /* glsl */ `
  varying vec3 n;
  void main() {
    vec3 v = normalize(n);
    float r = length(v.xy);
    vec2 uv = vec2(atan(v.x,v.z), asin(v.y)) * 8.;
    vec2 cell = vec2(1.732,1.);
    vec2 a = mod(uv,cell)-cell*.5;
    vec2 b = mod(uv+cell*.5,cell)-cell*.5;
    vec2 h = abs(dot(a,a)<dot(b,b)?a:b);
    float edge = max(h.y, dot(h,vec2(.866,.5)));
    float hex = smoothstep(.46,.5,edge) * (.4+.6*sin(time + p.y*3.));
    float rim = pow(1.-v.z,2.);
    float intensity = rim * 1.13 + (.07+.33*hex)*smoothstep(.64,.98,r);
    gl_FragColor = vec4(.18,.78,1.,intensity);
  }
`;

export const atmosphere =
  noise +
  /* glsl */ `
  uniform float radius, field;
  void main() {
    float d = length(p.xy);
    vec2 ray = p.xy / max(d,.001);
    float t = time * .32;
    float r = d / max(radius,.01);
    vec3 q = vec3(ray*4.,r*2.-t);
    float cloud = turbulence(q+2.*noise(q*1.7));
    float curl = turbulence(q*3. + cloud*2.);
    float plasma = cloud * .85 + curl * .52;
    float plume = max(.0,plasma-.55);
    float flame = 1.-smoothstep(.0,.06,abs((r-1.)-plume*plume*1.1));
    float attenuation = exp(-max(.0,r-1.)*8.);
    vec3 color = tint*tint*attenuation*(.82+plume*3.4);
    color += tint*flame*(plume*3.+.26);
    color += tint*tint * .3 * exp(-max(.0,r-1.)*2.);
    color *= power;
    float dist = abs(d-field);
    float arc = abs(d-field+.05+.15*(turbulence(vec3(ray*8.,t))-.5));
    vec3 blue = vec3(.058,.45,1.);
    color += blue * (exp(-dist*11.)*.54 + exp(-dist*180.) + exp(-arc*210.)*1.52
             + exp(-abs(p.y)*20.)*.38) * smoothstep(.0,.35,field);
    if(hole>0.) {
      vec2 uv = p.xy / max(radius,.01);
      float line = abs(uv.y+uv.x*.17);
      float disc = exp(-line*8.)*(.5+noise(vec3(uv*12.,time*4.)));
      vec3 light = vec3(1.,.32,.08)*(exp(-abs(r-1.)*6.)+disc);
      light += vec3(.78,.65,1.)*(exp(-abs(r-1.)*42.)+exp(-line*60.));
      color = mix(color,light,hole);
    }
    gl_FragColor = vec4(color,1.-smoothstep(1.53,1.72,d));
  }
`;
