// A small globe of the Earth for the orrery: coastlines drawn from a few hundred points, with the circles of latitude of
// Singapore and London on it, lit from the side where the Sun of the orrery stands.
import * as THREE from 'three';
import { canvasTex } from '../../core/textures';

/** rough coastlines: longitude and latitude in degrees */
const LAND: number[][] = [
  // Africa
  [-17, 15, -16, 21, -13, 27.5, -9.5, 31, -6, 35.5, 0, 36, 10, 37, 11, 33.5, 20, 31, 25, 32, 32, 31.2, 34, 28, 37, 21, 39, 15.5, 43, 11.5, 51, 12, 49, 6, 44, 1, 40, -3, 39, -8, 40.5, -14, 36, -19, 35.5, -24, 32.5, -27, 30, -31, 26, -34, 19, -34.7, 17.5, -30, 14.5, -23, 12, -16, 13.5, -9, 9, -1, 9.5, 4, 4, 6.3, -2, 5, -8, 4.5, -13, 8.5],
  // Europe and Asia
  [-9, 37, -9, 43, -1.5, 43.5, -1.5, 46.5, -4.5, 48.5, 1.5, 50.5, 4.5, 52.5, 8.5, 54, 8.5, 57, 10.5, 57.5, 11, 54.5, 14, 54, 19, 54.5, 21.5, 57.5, 24, 59.3, 30, 60, 22, 60.5, 21.5, 63, 25.5, 65.5, 22, 65.8, 17.5, 62, 18.5, 60, 16.5, 57, 14, 55.5, 12.5, 56.5, 10.5, 59.3, 6, 58.2, 5, 61.5, 12, 66, 18, 69.8, 26, 71, 32, 70, 41, 67, 34, 66.5, 38, 64, 44, 66.5, 44, 68.5, 54, 68.5, 60, 69, 68, 68.5, 68, 72.5, 75, 72.5, 80, 73.5, 87, 75, 100, 76.5, 105, 77.5, 113, 73.8, 128, 72.5, 140, 72.5, 152, 71, 161, 69.5, 171, 70, 180, 69, 180, 65, 178, 62.5, 170, 60, 163, 59.5, 162, 56, 157, 51, 155.5, 57, 160, 61, 155, 59.3, 142, 59.2, 135, 54.7, 141, 52.5, 140, 48, 135, 43.5, 130.5, 42.5, 127.5, 39.5, 129.4, 36, 126.5, 34.5, 126.5, 37.5, 121.5, 39.5, 121.5, 40.8, 118, 39, 122, 37, 119.3, 35, 121.8, 31.5, 121.5, 28.5, 118.5, 24.5, 114, 22.3, 110, 20.5, 106.5, 20, 105.8, 18.5, 109.2, 13, 107, 10.3, 105, 8.7, 104.5, 10.4, 102, 12.5, 100.5, 13.4, 99.3, 10, 100.3, 7.5, 103.4, 4.5, 104.2, 1.35, 103.4, 1.4, 101.3, 2.8, 100.3, 6, 98.3, 8.5, 98.7, 12, 97.5, 16.5, 94.5, 16, 94.2, 18.5, 91.5, 22.5, 87, 21.4, 82.3, 16.6, 80.2, 13.5, 79.8, 10.3, 77.5, 8, 75, 12.5, 72.8, 19, 72.6, 21.5, 70, 21, 69, 22.3, 66.8, 25, 61.5, 25.1, 57, 26, 54, 26.7, 50.3, 30, 48, 30, 50, 26.5, 51.5, 25.5, 54, 24.2, 56.3, 26, 59.8, 22.5, 57.7, 19, 55, 17, 52, 15.5, 45, 12.8, 43.2, 13.3, 42.6, 16.5, 39, 21.5, 35, 28, 34.3, 31.3, 36, 36, 30.5, 36.5, 27.3, 37, 26.3, 39.5, 29, 41.2, 36, 41.5, 41.5, 41.6, 37.5, 44.8, 39, 47, 33.5, 46, 30.5, 46.3, 28, 43.5, 28.5, 41.3, 26.5, 40.7, 23, 40.5, 24, 37.8, 22.5, 36.5, 21, 38, 19.4, 41.5, 13.7, 45.5, 12.4, 44, 18.3, 40, 16, 38, 15.6, 40, 10.3, 43.8, 8.8, 44.4, 3.2, 43.3, 3, 41.8, 0, 39, -0.7, 37.7, -2.2, 36.7, -5.6, 36],
  // North America
  [-168, 66, -156, 71.3, -141, 69.7, -128, 70, -115, 68, -108, 68, -95, 68.5, -94, 72, -85, 69.5, -82, 67.5, -87, 64.5, -94, 61, -94, 58.7, -88, 56.7, -82.3, 55, -82, 52.8, -79, 51.3, -79, 54.6, -77, 57, -78, 62.4, -70, 61, -65, 59, -61.5, 56.5, -56, 52, -60, 50, -66.5, 50, -65, 47.5, -61, 46, -66, 44, -70.5, 43, -70, 41.7, -74, 40.5, -75.5, 35.5, -81, 31.5, -80.2, 26, -81.2, 25.3, -82.8, 28, -84, 30, -89.5, 30, -94, 29.5, -97.3, 27.5, -97.7, 22, -95, 18.5, -91, 18.6, -90.3, 21.1, -87, 21.4, -88.3, 16, -83.5, 15, -83.5, 11, -79.7, 9.4, -77.5, 8.5, -80, 7.5, -85.7, 10, -91.5, 14, -95, 16, -105.5, 20, -109, 25.5, -114.7, 31.5, -109.8, 23.2, -115, 29, -117.2, 32.7, -120.6, 34.6, -124, 40, -124, 47, -123, 49, -130, 54.5, -135.5, 58.5, -146, 60.8, -152, 59, -162, 55.5, -157.5, 58.5, -162, 60, -165, 62, -161, 64.5],
  // Greenland, South America, Australia
  [-73, 78.3, -60, 82, -35, 83.5, -20, 81, -20, 75, -24, 70, -38, 65.5, -43, 60, -50, 62, -53, 67, -54, 70, -58, 75, -68, 76],
  [-77.5, 8.5, -72, 12, -64, 10.5, -57, 6, -51, 4, -50, 0, -44, -2.5, -35.2, -6, -35, -9, -39, -14, -39.5, -20, -42, -23, -48, -26, -49, -29, -53.5, -34, -58, -34.5, -57, -38, -62, -39, -65, -42, -66, -46, -69, -50.5, -68.5, -53.5, -72, -54, -75, -50, -73.5, -42, -73, -37, -71.5, -30, -70.3, -18.5, -76, -14, -81, -6, -80, -2.5, -80, 0.5, -77.3, 4],
  [114, -22, 113.5, -26, 115.7, -32, 118, -35, 124, -33, 131, -31.5, 135.5, -34.8, 138, -33, 140, -38, 146.5, -39, 150, -37.3, 153, -31, 153.2, -26, 149, -20.5, 145.5, -15, 142.5, -10.7, 141, -17, 136, -15, 136.8, -12.2, 132, -11.3, 129.5, -15, 125.5, -14.3, 122.2, -18],
  // Antarctica
  [-180, -90, -180, -78, -150, -77, -100, -73, -65, -64, -60, -74, -25, -77, 0, -70, 50, -66.5, 100, -66, 140, -66.5, 170, -72, 180, -78, 180, -90],
  // Borneo, Sumatra, Java, Sulawesi, New Guinea, the Philippines, Japan
  [109, 1.5, 113, 3.2, 117, 7, 119, 5, 117.5, 1, 116, -4, 111.5, -3.4, 109.5, -0.5],
  [95.3, 5.6, 98.5, 3.7, 103.5, -0.5, 106, -3, 105.7, -5.9, 102, -4, 98.7, 1],
  [105.2, -6.8, 108, -6.7, 114.4, -7.8, 114.4, -8.7, 108, -7.8],
  [119.5, 0, 121, 1, 125, 1.5, 121, 0.4, 123, -1, 121.5, -2, 122.5, -5, 120.5, -3, 120, -5.5, 119, -3],
  [131, -1, 135, -3.3, 138, -1.7, 144, -4, 150.5, -10.5, 144, -7.7, 138.5, -8.3, 133, -4],
  [120.5, 18.5, 122, 18.3, 121.5, 14.2, 124, 13, 125.5, 10, 126.2, 7, 122.5, 7, 122, 11, 120, 14.5],
  [130.2, 31.5, 131, 34, 136, 35.7, 139.5, 38.5, 140.2, 41.3, 141.5, 45.3, 145, 43.5, 141, 41.5, 141.8, 39, 140.5, 35.7, 136, 33.6],
  // Great Britain, Ireland, Iceland, Madagascar, New Zealand, Sri Lanka, Cuba, Baffin Island and its neighbours
  [-5.5, 50, 1.4, 51.2, 0, 53, -2, 56, -2, 57.7, -5, 58.5, -6, 56.5, -3, 54.5, -5, 53],
  [-10, 52, -6.3, 52.2, -6, 54.5, -8.5, 55.3, -10, 54],
  [-24, 65.5, -14, 65, -18.5, 63.4, -22.5, 64],
  [43.5, -22, 47, -25, 50.3, -15.5, 49.3, -12, 44.5, -16.5],
  [166.5, -46, 170.5, -46, 174.2, -41.5, 178.5, -37.7, 173, -34.5, 174.5, -39, 171, -42.5],
  [80, 9.7, 81.8, 7, 80.2, 6],
  [-85, 22, -75, 20, -77, 20, -82, 23],
  [-80, 73.5, -62, 66.5, -65, 62, -73, 64.5, -78, 70],
  [-90, 77, -62, 82.5, -78, 76.5],
  [-117, 73, -102, 72, -105, 69, -117, 70],
];

export interface Globe {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  /** where the Sun of the orrery stands, in the world */
  sun: THREE.Vector3;
  dispose(): void;
}

/** A globe of radius 1. Longitude 0 lies towards +x and the north pole up; a positive turn about y is eastwards. */
export function makeGlobe(places: { latitude: number; longitude: number }[]): Globe {
  const map = canvasTex(1024, 512, (c, w, h) => {
    const X = (lon: number): number => ((lon + 180) / 360) * w;
    const Y = (lat: number): number => ((90 - lat) / 180) * h;
    c.fillStyle = '#1c5f9e';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#5d8f4a';
    c.strokeStyle = '#8fb07a';
    c.lineWidth = 1.5;
    c.lineJoin = 'round';
    for (const p of LAND) {
      c.beginPath();
      for (let i = 0; i < p.length; i += 2) c.lineTo(X(p[i]), Y(p[i + 1]));
      c.closePath();
      c.fill();
      c.stroke();
    }
    // dry land and ice
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = 'rgba(214,184,120,0.75)';
    for (const [lon, lat, rx, ry] of [[10, 23, 28, 8], [48, 23, 9, 8], [62, 40, 12, 5], [102, 42, 12, 4], [133, -25, 13, 7], [22, -23, 6, 6], [-110, 32, 7, 6]]) {
      c.beginPath();
      c.ellipse(X(lon), Y(lat), (rx / 360) * w, (ry / 180) * h, 0, 0, Math.PI * 2);
      c.save();
      c.clip();
      for (const p of LAND) {
        c.beginPath();
        for (let i = 0; i < p.length; i += 2) c.lineTo(X(p[i]), Y(p[i + 1]));
        c.fill();
      }
      c.restore();
    }
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#eef4f8';
    c.fillRect(0, Y(-73), w, h);
    c.beginPath();
    c.ellipse(X(-42), Y(74), 40, 24, 0, 0, Math.PI * 2);
    c.fill();
    // the circle of latitude through each place, and the place itself
    for (const p of places) {
      c.fillStyle = '#ffe07a';
      c.fillRect(0, Y(p.latitude) - 2, w, 4);
      c.fillStyle = '#e02818';
      c.beginPath();
      c.ellipse(X(p.longitude), Y(p.latitude), 10 / Math.cos((p.latitude * Math.PI) / 180), 10, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#ffffff';
      c.lineWidth = 3;
      c.stroke();
    }
  });
  const sun = new THREE.Vector3();
  const material = new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, sun: { value: sun } },
    fog: false,
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vP; void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 p = modelMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `uniform sampler2D map; uniform vec3 sun; varying vec2 vUv; varying vec3 vN; varying vec3 vP;
      void main(){
        vec3 c = texture2D(map, vUv).rgb;
        float day = smoothstep(-0.03, 0.05, dot(normalize(vN), normalize(sun - vP)));
        float k = 0.09 + day * (0.55 + 0.75 * max(0.0, dot(normalize(vN), normalize(sun - vP))));
        // the drawn circles stay just visible on the night side
        float line = step(0.8, c.r) * step(c.b, 0.6) * step(0.55, c.g);
        gl_FragColor = vec4(c * max(k, line * 0.2), 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 28), material);
  mesh.name = 'orrery-globe';
  return {
    mesh,
    sun,
    dispose() {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      material.dispose();
      map.dispose();
    },
  };
}
