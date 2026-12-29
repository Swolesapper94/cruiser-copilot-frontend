import * as T from "three";

// Camera-space contact shading. Render only solid geometry into layer 1,
// so windows, annotation lines and the shadow catcher can't darken parts.
// The same depth pass serves orthographic sections and perspective orbits.
export function contactShading(renderer: T.WebGLRenderer, scene: T.Scene) {
  const target = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  });
  const depthOnly = new T.MeshDepthMaterial({
    side: T.DoubleSide,
    colorWrite: false,
  });
  const size = new T.Vector2();
  const inverse = new T.Matrix4();
  const uniforms = {
    workshopDepth: { value: target.depthTexture },
    workshopScreen: { value: size },
    workshopInverse: { value: inverse },
    workshopRadius: { value: 0 },
  };
  function include(mesh: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>) {
    const mat = mesh.material;
    if (mat.transparent) return;
    mesh.layers.enable(1);
    const prior = mat.onBeforeCompile;
    const cacheKey = mat.customProgramCacheKey();
    mat.customProgramCacheKey = () => cacheKey + "-contact";
    mat.onBeforeCompile = (shader, gl) => {
      prior.call(mat, shader, gl);
      Object.assign(shader.uniforms, uniforms);
      shader.fragmentShader =
        `
        uniform sampler2D workshopDepth;
        uniform vec2 workshopScreen;
        uniform mat4 workshopInverse;
        uniform float workshopRadius;
        float workshopAO(vec3 eye,vec3 n) {
          if(workshopRadius<=0.0)return 1.0;
          vec2 uv=gl_FragCoord.xy/workshopScreen;
          vec2 dir=vec2(.809,.588);
          // Perspective depth scales with distance. The inverse projection
          // translation is nonzero on both cameras. Check its w row instead.
          float limit=workshopRadius*2.4*workshopInverse[1][1]/workshopScreen.y;
          if(abs(workshopInverse[2][3])>0.0)limit*=abs(eye.z);
          float sum=0.0;
          // Sample a spiral in view space. Limit the depth reach so separate
          // components in an exploded view never share a long dark halo.
          for(int i=0;i<16;i++){
            float r=(float(i)+1.25)/17.25;
            vec2 q=uv+dir*(1.4+workshopRadius*r*r)/workshopScreen;
            dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
            if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.))))continue;
            float z=texture2D(workshopDepth,q).x;
            if(z>=1.0)continue;
            vec4 v=workshopInverse*vec4(vec3(q,z)*2.0-1.0,1.);
            vec3 offset=v.xyz/v.w-eye;
            float d=max(length(offset),.000001);
            float weight=1.0-smoothstep(.18,1.5,d/max(.000001,limit));
            sum+=max(0.0,dot(n,offset)/d-.116)*weight;
          }
          return clamp(1.0-sum*.127,.39,1.0);
        }
      ` +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
        outgoingLight*=workshopAO(-vViewPosition,nonPerturbedNormal);
        #include <opaque_fragment>
      `,
        );
    };
  }
  function prepare(camera: T.Camera, fast: boolean, view = scene) {
    if (fast) {
      uniforms.workshopRadius.value = 0;
      return;
    }
    renderer.getDrawingBufferSize(size);
    const ratio = Math.min(1, 1850 / Math.max(size.x, size.y));
    target.setSize(Math.ceil(size.x * ratio), Math.ceil(size.y * ratio));
    uniforms.workshopRadius.value = Math.max(
      9,
      Math.min(size.x, size.y) * 0.049,
    );
    inverse.copy(camera.projectionMatrixInverse);
    const mask = camera.layers.mask;
    const old = renderer.getRenderTarget();
    const shadows = renderer.shadowMap.enabled;
    try {
      camera.layers.set(1);
      renderer.shadowMap.enabled = false;
      renderer.setRenderTarget(target);
      view.overrideMaterial = depthOnly;
      renderer.render(view, camera);
    } finally {
      view.overrideMaterial = null;
      camera.layers.mask = mask;
      renderer.setRenderTarget(old);
      renderer.shadowMap.enabled = shadows;
    }
  }
  return {
    include,
    prepare,
    dispose() {
      target.dispose();
      depthOnly.dispose();
    },
  };
}
