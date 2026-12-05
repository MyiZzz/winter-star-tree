// Render the laboratory's shared frame with two WebGL2 draws and a shared depth buffer.
import { createProgram } from '../../src/gl-program.js';

const giftVertex = `#version 300 es
precision highp float;
layout(location=0) in vec4 aPosition;
layout(location=1) in vec4 aStyle;
uniform vec2 uView;
out vec2 vUv;
out vec2 vStyle;
const vec2 square[6] = vec2[6](
  vec2(-.5,-.5),vec2(.5,-.5),vec2(-.5,.5),vec2(-.5,.5),vec2(.5,-.5),vec2(.5,.5)
);
void main() {
  vec2 q = square[gl_VertexID];
  float c = cos(aStyle.y), s = sin(aStyle.y);
  vec2 offset = vec2(c*q.x-s*q.y,s*q.x+c*q.y)*aPosition.w*2.0/uView;
  gl_Position = vec4(aPosition.xy+offset,-.48*aPosition.z,1.0);
  vec2 tile = vec2(mod(aStyle.x,6.0),floor(aStyle.x/6.0));
  vUv = (tile + vec2(.5+q.x,.5-q.y)*.98 + .01) / vec2(6.0,4.0);
  vStyle = aStyle.zw;
}`;
const giftFragment = `#version 300 es
precision highp float;
uniform sampler2D uAtlas;
in vec2 vUv;
in vec2 vStyle;
out vec4 color;
void main() {
  vec4 gift = texture(uAtlas,vUv);
  if(gift.a*vStyle.x < .13) discard;
  color = vec4(gift.rgb*vStyle.y,gift.a*vStyle.x);
}`;
const pointVertex = `#version 300 es
precision highp float;
layout(location=0) in vec4 aPosition;
layout(location=1) in vec4 aColor;
uniform float uDpr;
out vec4 vColor;
void main() {
  gl_Position = vec4(aPosition.xy,-.48*aPosition.z,1.0);
  gl_PointSize = max(1.0,aPosition.w*uDpr);
  vColor = aColor;
}`;
const pointFragment = `#version 300 es
precision highp float;
in vec4 vColor;
out vec4 color;
void main() {
  float radius = length(2.0*gl_PointCoord-1.0);
  float glow = max(0.0,1.0-radius);
  color = vec4(vColor.rgb,vColor.a*(glow*glow*.76+(1.0-smoothstep(.04,.52,radius))*.52));
}`;

export async function createRenderer(canvas, atlas) {
  const gl = canvas.getContext('webgl2', { depth:true, alpha:true, antialias:false });
  if (!gl) throw new Error('当前浏览器无法启动 WebGL 2');
  const points = createProgram(gl, pointVertex, pointFragment);
  const gifts = createProgram(gl, giftVertex, giftFragment);
  const dprUniform = gl.getUniformLocation(points, 'uDpr');
  const viewUniform = gl.getUniformLocation(gifts, 'uView');

  function geometry(instanced) {
    const vao = gl.createVertexArray();
    const buffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (let i=0;i<2;i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, 16*i);
      if(instanced) gl.vertexAttribDivisor(i, 1);
    }
    return {vao,buffer};
  }

  const particles = geometry(false);
  const ornaments = geometry(true);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.clearColor(0,0,0,0);
  gl.enable(gl.BLEND);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  let width=1,height=1,dpr=1;

  return {
    resize(nextWidth,nextHeight,nextDpr) {
      width=nextWidth;
      height=nextHeight;
      dpr=nextDpr;
      canvas.width=Math.max(1,Math.round(width*dpr));
      canvas.height=Math.max(1,Math.round(height*dpr));
      gl.viewport(0,0,canvas.width,canvas.height);
    },
    render(frame) {
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.useProgram(gifts);
      gl.uniform2f(viewUniform,width,height);
      gl.bindVertexArray(ornaments.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER,ornaments.buffer);
      gl.bufferData(gl.ARRAY_BUFFER,frame.gifts,gl.DYNAMIC_DRAW);
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArraysInstanced(gl.TRIANGLES,0,6,frame.gifts.length/8);
      gl.useProgram(points);
      gl.uniform1f(dprUniform,dpr);
      gl.bindVertexArray(particles.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER,particles.buffer);
      gl.bufferData(gl.ARRAY_BUFFER,frame.particles,gl.DYNAMIC_DRAW);
      gl.depthMask(false);
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.POINTS,0,frame.particles.length/8);
    },
    dispose() {
      for (const entry of [particles,ornaments]) {
        gl.deleteBuffer(entry.buffer);
        gl.deleteVertexArray(entry.vao);
      }
      gl.deleteProgram(points);
      gl.deleteProgram(gifts);
      gl.deleteTexture(texture);
    },
  };
}
